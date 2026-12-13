import type { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { addDays, computeStreak, dayKey, diffDays } from "@/lib/dates";
import { NotFoundError } from "@/lib/errors";
import { listFollowUps } from "@/lib/services/notes";
import { MISSING_AFTER_DAYS } from "@/lib/services/summary";
import { groupTrail } from "@/lib/services/trail";
import { visitorsToFollow } from "@/lib/services/visitors";
import { upcomingVisits } from "@/lib/services/visits";
import { inboxSeenSchema, parse } from "@/lib/validation";
import { Attendance } from "@/models/Attendance";
import { Devotional } from "@/models/Devotional";
import { LessonProgress } from "@/models/LessonProgress";
import { Prayer } from "@/models/Prayer";
import { User } from "@/models/User";
import type { Birthday, CareAlert, CareReason, InboxItem, LeaderToday } from "@/types";

/** Quanto tempo algo fica na caixa "Para responder" sem ser visto (ADR 0041). */
export const INBOX_DAYS = 14;
export const INBOX_LIMIT = 50;
/** Pedido aberto sem notícia há tantos dias vira motivo de cuidado (ADR 0042). */
export const STALE_PRAYER_DAYS = 30;
/** Faltou a tantos encontros seguidos (ADR 0042). */
export const ABSENT_MEETINGS = 2;
export const BIRTHDAY_DAYS = 14;

type Member = { _id: Types.ObjectId; name: string };

const membersOf = (leaderId: string) => User.find({ leader: leaderId, role: "disciple" }).select("name").sort({ name: 1 }).lean<Member[]>();

// ---------- Caixa "Para responder" (ADR 0041) ----------

/**
 * O que chegou dos discípulos nos últimos 14 dias e o líder ainda não viu: reflexões sem resposta,
 * pedidos novos, atualizados ou respondidos, e lições concluídas. Reflexão privada nunca entra.
 */
export async function getInbox(leaderId: string, members?: Member[]): Promise<InboxItem[]> {
  await connectDB();
  members ??= await membersOf(leaderId);
  const ids = members.map((m) => m._id);
  const names = new Map(members.map((m) => [String(m._id), m.name]));
  const since = new Date(Date.now() - INBOX_DAYS * 86_400_000);
  const unseen = { user: { $in: ids }, leaderSeen: { $ne: true }, updatedAt: { $gte: since } };

  const [devs, prayers, lessons, trail] = await Promise.all([
    // O dia do devocional também precisa ser recente: um registro antigo pode ter sido gravado agora (importação, seed)
    Devotional.find({ ...unseen, date: { $gte: addDays(dayKey(), -INBOX_DAYS) }, private: { $ne: true }, reply: { $in: ["", null] }, amen: { $ne: true } })
      .sort({ date: -1, updatedAt: -1 })
      .limit(INBOX_LIMIT)
      .lean(),
    Prayer.find(unseen).sort({ updatedAt: -1 }).limit(INBOX_LIMIT).lean(),
    LessonProgress.find(unseen).sort({ updatedAt: -1 }).limit(INBOX_LIMIT).lean(),
    groupTrail(leaderId),
  ]);
  const titles = new Map(trail.lessons.map((l) => [l.slug, l.title]));
  const who = (user: unknown) => ({ discipleId: String(user), discipleName: names.get(String(user)) ?? "" });

  const items: InboxItem[] = [
    ...devs.map((d) => ({
      kind: "devotional" as const,
      id: String(d._id),
      ...who(d.user),
      at: d.updatedAt.toISOString(),
      date: d.date,
      passage: d.passage ?? "",
      reflection: d.reflection,
      highlight: !!d.highlight,
    })),
    ...prayers.map((p) => ({
      kind: "prayer" as const,
      id: String(p._id),
      ...who(p.user),
      at: p.updatedAt.toISOString(),
      text: p.text,
      visibility: p.visibility === "group" ? ("group" as const) : ("leader" as const),
      answered: p.answered,
      // Pedidos antigos podem não ter as listas no banco
      update: p.updates?.at(-1)?.text ?? null,
      prayingByMe: (p.prayingBy ?? []).map(String).includes(leaderId),
    })),
    ...lessons.map((l) => ({
      kind: "lesson" as const,
      id: String(l._id),
      ...who(l.user),
      at: l.updatedAt.toISOString(),
      slug: l.lesson,
      title: titles.get(l.lesson) ?? "Lição removida da trilha",
      answer: l.answer,
    })),
  ];
  // Mais novo primeiro; no empate, o devocional do dia mais recente
  const day = (i: InboxItem) => (i.kind === "devotional" ? i.date : i.at.slice(0, 10));
  return items.sort((a, b) => b.at.localeCompare(a.at) || day(b).localeCompare(day(a))).slice(0, INBOX_LIMIT);
}

/** "Visto": tira um item (ou tudo) da caixa. Só itens dos discípulos do próprio líder (IDOR → 404). */
export async function markInboxSeen(leaderId: string, input: unknown): Promise<void> {
  const data = parse(inboxSeenSchema, input);
  await connectDB();
  const ids = await User.find({ leader: leaderId, role: "disciple" }).distinct("_id");
  const seen = { $set: { leaderSeen: true } };
  if ("all" in data) {
    const unseen = { user: { $in: ids }, leaderSeen: { $ne: true } };
    await Promise.all([Devotional.updateMany(unseen, seen), Prayer.updateMany(unseen, seen), LessonProgress.updateMany(unseen, seen)]);
    return;
  }
  const filter = { _id: data.id, user: { $in: ids } };
  const res = await (data.kind === "devotional"
    ? Devotional.updateOne({ ...filter, private: { $ne: true } }, seen)
    : data.kind === "prayer"
      ? Prayer.updateOne(filter, seen)
      : LessonProgress.updateOne(filter, seen));
  if (res.matchedCount !== 1) throw new NotFoundError("Item não encontrado");
}

// ---------- Motivos de cuidado (ADR 0042) ----------

const PRIORITY: CareReason["kind"][] = ["talk", "missing", "new", "absent", "prayer"];

/**
 * Quem precisa de cuidado e por quê: pediu para conversar, sumiu do devocional (com a sequência que tinha),
 * entrou e não começou, faltou aos últimos encontros ou tem um pedido aberto sem notícia há 30 dias.
 */
export async function getCareAlerts(leaderId: string, today = dayKey()): Promise<CareAlert[]> {
  await connectDB();
  const members = await User.find({ leader: leaderId, role: "disciple" }).select("name createdAt talkRequest").sort({ name: 1 }).lean();
  const ids = members.map((m) => m._id);
  const [devs, meetings, prayers] = await Promise.all([
    Devotional.find({ user: { $in: ids } }).select("user date").lean(),
    Attendance.find({ leader: leaderId, date: { $lte: today } }).sort({ date: -1 }).limit(ABSENT_MEETINGS).select("date present").lean(),
    Prayer.find({ user: { $in: ids }, answered: false }).select("user text createdAt updates").lean(),
  ]);

  const dates = new Map<string, string[]>();
  for (const d of devs) dates.set(String(d.user), [...(dates.get(String(d.user)) ?? []), d.date]);

  const alerts = members.map((m) => {
    const id = String(m._id);
    const joined = dayKey(m.createdAt);
    const keys = (dates.get(id) ?? []).sort();
    const reasons: CareReason[] = [];

    if (m.talkRequest) reasons.push({ kind: "talk", note: m.talkRequest.note ?? "", since: m.talkRequest.at.toISOString() });

    const last = keys.at(-1);
    if (last && diffDays(last, today) >= MISSING_AFTER_DAYS) {
      reasons.push({ kind: "missing", days: diffDays(last, today), streak: computeStreak(keys, last).current });
    } else if (!last && diffDays(joined, today) >= MISSING_AFTER_DAYS) {
      reasons.push({ kind: "new", days: diffDays(joined, today) });
    }

    // Só conta encontros depois de ele entrar
    if (meetings.length === ABSENT_MEETINGS && meetings.every((a) => a.date >= joined && !a.present.map(String).includes(id))) {
      reasons.push({ kind: "absent", meetings: ABSENT_MEETINGS });
    }

    const stale = prayers
      .filter((p) => String(p.user) === id)
      .map((p) => ({ text: p.text, days: diffDays(dayKey(p.updates?.at(-1)?.createdAt ?? p.createdAt), today) })) // pedido antigo: sem a lista
      .filter((p) => p.days >= STALE_PRAYER_DAYS)
      .sort((a, b) => b.days - a.days)[0];
    if (stale) reasons.push({ kind: "prayer", days: stale.days, text: stale.text.length > 80 ? `${stale.text.slice(0, 79)}…` : stale.text });

    return { id, name: m.name, reasons };
  });

  const rank = (a: CareAlert) => PRIORITY.indexOf(a.reasons[0].kind);
  const missingDays = (a: CareAlert) => a.reasons.find((r) => r.kind === "missing")?.days ?? 0;
  return alerts
    .filter((a) => a.reasons.length)
    .sort((a, b) => rank(a) - rank(b) || b.reasons.length - a.reasons.length || missingDays(b) - missingDays(a) || a.name.localeCompare(b.name));
}

// ---------- Aniversários (ADR 0043) ----------

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Próximo aniversário a partir de hoje (hoje conta). 29/02 vira 28/02 nos anos que não são bissextos. */
export function nextBirthday(birthDate: string, today = dayKey()): string {
  const on = (y: number) => `${y}-${birthDate.slice(5) === "02-29" && !isLeap(y) ? "02-28" : birthDate.slice(5)}`;
  const year = Number(today.slice(0, 4));
  return on(year) >= today ? on(year) : on(year + 1);
}

export async function upcomingBirthdays(leaderId: string, today = dayKey(), days = BIRTHDAY_DAYS): Promise<Birthday[]> {
  await connectDB();
  const members = await User.find({ leader: leaderId, role: "disciple", birthDate: { $exists: true } }).select("name birthDate").lean();
  return members
    .map((m) => {
      const date = nextBirthday(m.birthDate!, today);
      return { id: String(m._id), name: m.name, date, inDays: diffDays(today, date) };
    })
    .filter((b) => b.inDays <= days)
    .sort((a, b) => a.inDays - b.inDays || a.name.localeCompare(b.name));
}

// ---------- Painel "Hoje" (ADR 0047) ----------

export async function getLeaderToday(leaderId: string, today = dayKey()): Promise<LeaderToday> {
  const [alerts, inbox, followUps, birthdays, visits, visitors] = await Promise.all([
    getCareAlerts(leaderId, today),
    getInbox(leaderId),
    listFollowUps(leaderId, today),
    upcomingBirthdays(leaderId, today),
    upcomingVisits(leaderId, today),
    visitorsToFollow(leaderId, today),
  ]);
  return { alerts, inbox, followUps, birthdays, visits, visitors };
}
