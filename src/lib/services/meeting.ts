import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { addDays, dayKey } from "@/lib/dates";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { upcomingBirthdays } from "@/lib/services/leader-today";
import { listLeaderPrayers } from "@/lib/services/prayers";
import { groupLeader } from "@/lib/services/reading";
import { getRsvpSummary } from "@/lib/services/rsvp";
import { groupTrail } from "@/lib/services/trail";
import { meetingSchema, parse, scheduleSchema, scheduleSkipSchema } from "@/lib/validation";
import { Attendance } from "@/models/Attendance";
import { Devotional } from "@/models/Devotional";
import { LessonProgress } from "@/models/LessonProgress";
import { User } from "@/models/User";
import type { GroupMeeting, MeetingAgenda, MeetingSchedule, ScheduleItem, UpcomingMeeting } from "@/types";

/** Até 7 encontros fixos, um por dia da semana: a presença é guardada por data (ADR 0049). */
export const SCHEDULE_LIMIT = 7;
const SEARCH_DAYS = 56; // procura o próximo encontro fixo em até 8 semanas (dias cancelados seguidos)

type Stored = {
  meeting?: { date?: string | null; time?: string | null; place?: string | null } | null;
  schedule?: { _id: unknown; title?: string | null; weekday: number; time: string; place: string; skipped?: string[] | null }[] | null;
} | null;

export const weekdayOf = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();

/** Dias de encontro de `from` a `to` (inclusive): os fixos da semana e o avulso, por data e horário (ADR 0049). */
export function meetingDays(l: Stored | undefined, from: string, to: string): UpcomingMeeting[] {
  const out: UpcomingMeeting[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const s of l?.schedule ?? []) {
      if (s.weekday !== weekdayOf(d)) continue;
      out.push({ date: d, time: s.time, place: s.place, ...(s.title && { title: s.title }), scheduleId: String(s._id), skipped: !!s.skipped?.includes(d) });
    }
  }
  const m = l?.meeting;
  if (m?.date && m.time && m.place && m.date >= from && m.date <= to) out.push({ date: m.date, time: m.time, place: m.place, scheduleId: null, skipped: false });
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
}

const plain = ({ date, time, place, title }: UpcomingMeeting): GroupMeeting => ({ date, time, place, ...(title && { title }) });

/** O próximo encontro que vai acontecer, de hoje em diante. Encontro que já passou some sozinho. */
export function nextMeeting(l: Stored | undefined, today = dayKey()): GroupMeeting | null {
  const far = [addDays(today, SEARCH_DAYS), l?.meeting?.date ?? ""].sort().at(-1)!; // avulso marcado para longe
  const next = meetingDays(l, today, far).find((m) => !m.skipped);
  return next ? plain(next) : null;
}

/** O encontro mais recente que já chegou (hoje ou antes), para marcar a presença. */
export function lastMeeting(l: Stored | undefined, today = dayKey()): GroupMeeting | null {
  const recent = meetingDays(l, addDays(today, -13), today).filter((m) => !m.skipped).at(-1);
  if (recent) return plain(recent);
  const m = l?.meeting; // avulso antigo: continua aparecendo até o líder marcar outro (ADR 0029)
  return m?.date && m.time && m.place && m.date <= today ? { date: m.date, time: m.time, place: m.place } : null;
}

/** Próximo encontro do grupo de quem pede (ADR 0026 e 0049). */
export async function getGroupMeeting(userId: string): Promise<GroupMeeting | null> {
  return nextMeeting(await groupLeader(userId));
}

// ---------- Encontros fixos da semana (ADR 0049) ----------

type StoredItem = NonNullable<NonNullable<Stored>["schedule"]>[number];
const toItem = (s: StoredItem): ScheduleItem => ({ id: String(s._id), title: s.title ?? "", weekday: s.weekday, time: s.time, place: s.place });
const byWeekday = (a: StoredItem, b: StoredItem) => a.weekday - b.weekday || a.time.localeCompare(b.time);

async function loadSchedule(leaderId: string) {
  await connectDB();
  return (await User.findOne({ _id: leaderId, role: "leader" }).select("meeting schedule").lean()) as Stored;
}

/** Os encontros fixos, os dias das próximas 2 semanas (com os cancelados) e o avulso. */
export async function getMeetingSchedule(leaderId: string, today = dayKey()): Promise<MeetingSchedule> {
  const l = await loadSchedule(leaderId);
  const m = l?.meeting;
  return {
    schedule: [...(l?.schedule ?? [])].sort(byWeekday).map(toItem),
    upcoming: meetingDays(l, today, addDays(today, 13)),
    extra: m?.date && m.time && m.place && m.date >= today ? { date: m.date, time: m.time, place: m.place } : null,
  };
}

function assertFreeDay(l: Stored, weekday: number, except?: string) {
  if ((l?.schedule ?? []).some((s) => s.weekday === weekday && String(s._id) !== except)) {
    throw new ConflictError("Já existe um encontro fixo nesse dia da semana");
  }
}

export async function addScheduleItem(leaderId: string, input: unknown): Promise<ScheduleItem> {
  const item = parse(scheduleSchema, input);
  const l = await loadSchedule(leaderId);
  if ((l?.schedule?.length ?? 0) >= SCHEDULE_LIMIT) throw new ConflictError("O grupo já tem um encontro fixo em cada dia da semana");
  assertFreeDay(l, item.weekday);
  const after = await User.findOneAndUpdate({ _id: leaderId, role: "leader" }, { $push: { schedule: { ...item, skipped: [] } } }, { returnDocument: "after" })
    .select("schedule")
    .lean();
  return toItem(after!.schedule!.at(-1)!);
}

function findItem(l: Stored, id: unknown) {
  const item = isValidObjectId(id) ? l?.schedule?.find((s) => String(s._id) === String(id)) : undefined;
  if (!item) throw new NotFoundError("Encontro fixo não encontrado");
  return item;
}

/** Muda dia, horário, local ou nome. Mudou o dia da semana: os cancelamentos antigos deixam de valer. */
export async function updateScheduleItem(leaderId: string, id: unknown, input: unknown): Promise<ScheduleItem> {
  const next = parse(scheduleSchema, input);
  const l = await loadSchedule(leaderId);
  const item = findItem(l, id);
  assertFreeDay(l, next.weekday, String(id));
  const skipped = next.weekday === item.weekday ? (item.skipped ?? []) : [];
  await User.updateOne({ _id: leaderId, "schedule._id": item._id }, { $set: { "schedule.$": { _id: item._id, ...next, skipped } } });
  return toItem({ _id: item._id, ...next });
}

export async function removeScheduleItem(leaderId: string, id: unknown): Promise<void> {
  const item = findItem(await loadSchedule(leaderId), id);
  await User.updateOne({ _id: leaderId }, { $pull: { schedule: { _id: item._id } } });
}

/** "Não vai ter nesta semana" (ou volta a ter) num dia do encontro fixo. Só guarda datas de hoje em diante. */
export async function setScheduleSkip(leaderId: string, id: unknown, input: unknown, today = dayKey()): Promise<{ date: string; skipped: boolean }> {
  const { date, skipped } = parse(scheduleSkipSchema, input);
  const item = findItem(await loadSchedule(leaderId), id);
  if (weekdayOf(date) !== item.weekday) throw new ValidationError("Esse encontro não acontece nesse dia da semana");
  const dates = (item.skipped ?? []).filter((d) => d >= today && d !== date);
  await User.updateOne({ _id: leaderId, "schedule._id": item._id }, { $set: { "schedule.$.skipped": skipped ? [...dates, date].sort() : dates } });
  return { date, skipped };
}

/** O líder marca o próximo encontro (substitui o anterior). */
export async function setGroupMeeting(leaderId: string, input: unknown): Promise<GroupMeeting> {
  const meeting = parse(meetingSchema, input);
  await connectDB();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $set: { meeting } });
  return meeting;
}

export async function clearGroupMeeting(leaderId: string): Promise<void> {
  await connectDB();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $unset: { meeting: 1 } });
}

/** Quantos dias de reflexões destacadas e de lições concluídas entram na pauta (ADR 0045). */
export const AGENDA_HIGHLIGHT_DAYS = 30;
export const AGENDA_LESSON_DAYS = 7;

/**
 * Pauta do encontro, só para o líder (ADR 0045): o encontro anterior (registro e quem faltou), pedidos abertos
 * (os do grupo para orar juntos e os "só para o líder", que não são lidos no grupo), reflexões que ele destacou,
 * lições concluídas na semana e aniversários.
 */
export async function getMeetingAgenda(leaderId: string, today = dayKey()): Promise<MeetingAgenda> {
  await connectDB();
  const [leader, members] = await Promise.all([
    User.findById(leaderId).select("meeting schedule").lean(),
    User.find({ leader: leaderId, role: "disciple" }).select("name createdAt").sort({ name: 1 }).lean(),
  ]);
  const ids = members.map((m) => m._id);
  const names = new Map(members.map((m) => [String(m._id), m.name]));
  const meeting = nextMeeting(leader as Stored, today);

  const [lastDoc, prayers, highlights, lessons, trail, birthdays, rsvp] = await Promise.all([
    Attendance.findOne({ leader: leaderId, date: { $lt: meeting?.date ?? addDays(today, 1) } })
      .sort({ date: -1 })
      .lean(),
    listLeaderPrayers(leaderId),
    Devotional.find({ user: { $in: ids }, highlight: true, private: { $ne: true }, date: { $gte: addDays(today, -AGENDA_HIGHLIGHT_DAYS) } })
      .sort({ date: -1 })
      .lean(),
    LessonProgress.find({ user: { $in: ids }, completedAt: { $gte: new Date(Date.now() - AGENDA_LESSON_DAYS * 86_400_000) } }).lean(),
    groupTrail(leaderId),
    upcomingBirthdays(leaderId, today),
    meeting ? getRsvpSummary(leaderId, meeting.date) : null,
  ]);

  const present = new Set((lastDoc?.present ?? []).map(String));
  const last = lastDoc && {
    date: lastDoc.date,
    summary: lastDoc.summary ?? "",
    absent: members.filter((x) => dayKey(x.createdAt) <= lastDoc.date && !present.has(String(x._id))).map((x) => x.name),
  };

  const titles = new Map(trail.lessons.map((l) => [l.slug, l.title]));
  const bySlug = new Map<string, string[]>();
  for (const l of lessons) bySlug.set(l.lesson, [...(bySlug.get(l.lesson) ?? []), names.get(String(l.user)) ?? ""]);

  const open = prayers.filter((p) => !p.answered);
  return {
    meeting,
    rsvp,
    last: last || null,
    groupPrayers: open.filter((p) => p.visibility === "group"),
    leaderPrayers: open.filter((p) => p.visibility === "leader"),
    highlights: highlights.map((d) => ({ id: String(d._id), name: names.get(String(d.user)) ?? "", date: d.date, passage: d.passage ?? "", reflection: d.reflection })),
    lessons: [...bySlug].map(([slug, who]) => ({ title: titles.get(slug) ?? "Lição removida da trilha", names: who.sort() })),
    birthdays,
  };
}
