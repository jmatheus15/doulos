import type { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { addDays, dayKey, formatLongDay } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { mailConfigured, sendMail, siteUrl } from "@/lib/mail";
import { DEFAULT_REMINDER_HOUR } from "@/lib/reminder-hours";
import { getLeaderToday, upcomingBirthdays } from "@/lib/services/leader-today";
import { meetingDays, nextMeeting, weekdayOf } from "@/lib/services/meeting";
import { notify, pushConfigured, sendPush } from "@/lib/services/notify";
import { parse, pushSubscriptionSchema, pushUnsubscribeSchema } from "@/lib/validation";
import { Devotional } from "@/models/Devotional";
import { CronLock } from "@/models/CronLock";
import { PushSubscription } from "@/models/PushSubscription";
import { User } from "@/models/User";
import type { GroupMeeting, LeaderToday } from "@/types";

/** Guarda (ou move para este usuário) a inscrição de push de um aparelho. */
export async function subscribePush(userId: string, input: unknown): Promise<void> {
  const { endpoint, keys } = parse(pushSubscriptionSchema, input);
  await connectDB();
  // Mesmo aparelho usado por outra pessoa antes: o endpoint passa a ser de quem está logado agora
  await PushSubscription.updateOne({ endpoint }, { $set: { user: userId, keys } }, { upsert: true });
}

/** Remove a inscrição deste aparelho (só se for do usuário). Idempotente. */
export async function unsubscribePush(userId: string, input: unknown): Promise<void> {
  const { endpoint } = parse(pushUnsubscribeSchema, input);
  await connectDB();
  await PushSubscription.deleteOne({ endpoint, user: userId });
}

export const REMINDER = {
  title: "Hora do devocional",
  body: "Você ainda não registrou o devocional de hoje. Que tal agora?",
  url: "/discipulo",
};

const hourFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "America/Sao_Paulo" });

/** Hora cheia em Brasília (0 a 23). */
export const brasiliaHour = (d = new Date()) => Number(hourFormat.format(d));

/** Tarefa que roda uma vez por dia, mesmo que o cron dispare duas vezes (ADR 0053). */
async function once(task: string, day: string): Promise<boolean> {
  try {
    await CronLock.create({ _id: `${task}:${day}` });
    return true;
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return false;
    throw error;
  }
}

/**
 * Chamado de hora em hora, das 6h às 22h de Brasília, por crons diários da Vercel (ADR 0053). Avisa os discípulos que
 * ainda não fizeram o devocional hoje e cuja hora do lembrete já chegou (sem hora escolhida, 20h), por notificação
 * (ADR 0019) e, para quem pediu, por e-mail (ADR 0022). Cada pessoa recebe no máximo um lembrete por dia: o cron da
 * Vercel dispara em algum momento da hora e pode atrasar, então quem ficou para trás é avisado na hora seguinte.
 * A partir das 20h, uma vez por dia: véspera do encontro e resumo do líder.
 */
export async function sendDailyReminders(now = new Date()) {
  const push = pushConfigured();
  const mail = mailConfigured();
  if (!push && !mail) throw new AppError("Nenhum canal de lembrete configurado", 503, "reminders_not_configured");

  await connectDB();
  const today = dayKey(now);
  const hour = brasiliaHour(now);
  const doneToday = await Devotional.distinct("user", { date: today });
  const due = await User.find({
    role: "disciple",
    _id: { $nin: doneToday },
    remindedOn: { $ne: today },
    $or: [{ reminderHour: { $lte: hour } }, ...(hour >= DEFAULT_REMINDER_HOUR ? [{ reminderHour: { $exists: false } }] : [])],
  }).distinct("_id");
  // Marca antes de enviar: dois disparos ao mesmo tempo não lembram a mesma pessoa duas vezes
  const pending: Types.ObjectId[] = [];
  for (const id of due) if ((await User.updateOne({ _id: id, remindedOn: { $ne: today } }, { $set: { remindedOn: today } })).modifiedCount) pending.push(id);

  const evening = hour >= DEFAULT_REMINDER_HOUR && (await once("evening", today));
  return {
    hour,
    pending: pending.length,
    ...(push ? await pushReminders(pending) : {}),
    ...(mail ? await emailReminders(pending) : {}),
    ...(evening && push ? await meetingReminders(today) : {}),
    ...(evening ? await leaderDigests({ push, mail }, today) : {}),
  };
}

/** Véspera do encontro (ADR 0027 e 0049): avisa o grupo inteiro, líder incluído. Roda uma vez, a partir das 20h. */
export async function meetingReminders(today = dayKey()) {
  const tomorrow = addDays(today, 1);
  const leaders = await User.find({ role: "leader", $or: [{ "meeting.date": tomorrow }, { "schedule.weekday": weekdayOf(tomorrow) }] })
    .select("meeting schedule")
    .lean();
  let meetings = 0;
  for (const l of leaders) {
    const days = meetingDays(l, tomorrow, tomorrow).filter((m) => !m.skipped); // "não vai ter nesta semana" não avisa
    if (!days.length) continue;
    const members = await User.find({ leader: l._id, role: "disciple" }).distinct("_id");
    const body = days.map((m) => `${m.title ? `${m.title}, às` : "Às"} ${m.time}, em ${m.place}.`).join(" ");
    await notify([l._id, ...members], { title: "Encontro amanhã", body, url: "/" });
    meetings++;
  }
  return { meetings };
}

const pushReminders = (pending: Types.ObjectId[]) => sendPush(pending, REMINDER);

async function emailReminders(pending: Types.ObjectId[]) {
  const users = await User.find({ _id: { $in: pending }, emailReminders: true }).select("name email").lean();
  const results = await Promise.allSettled(
    users.map((u) =>
      sendMail({
        to: u.email,
        subject: REMINDER.title,
        text: [
          `Olá, ${u.name.split(" ")[0]}!`,
          "",
          REMINDER.body,
          `${siteUrl()}${REMINDER.url}`,
          "",
          `Para não receber mais este e-mail, desligue em ${siteUrl()}/conta.`,
        ].join("\n"),
      }),
    ),
  );
  const emailsSent = results.filter((r) => r.status === "fulfilled").length;
  return { emails: users.length, emailsSent, emailsFailed: users.length - emailsSent };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Texto do resumo de domingo do líder (ADR 0046), sem nome nem conteúdo: aparece na tela de bloqueio. "" = nada a dizer. */
export function digestText(t: LeaderToday, meeting: GroupMeeting | null, today = dayKey()): string {
  const due = t.followUps.filter((f) => f.followUpOn <= addDays(today, 7)).length;
  const parts = [
    t.inbox.length && plural(t.inbox.length, "item para responder", "itens para responder"),
    t.alerts.length && plural(t.alerts.length, "pessoa precisa de atenção", "pessoas precisam de atenção"),
    due && plural(due, "próximo passo nesta semana", "próximos passos nesta semana"),
    t.birthdays.filter((b) => b.inDays <= 7).length && plural(t.birthdays.filter((b) => b.inDays <= 7).length, "aniversário", "aniversários"),
    t.visits.length && plural(t.visits.length, "visita marcada", "visitas marcadas"),
    t.visitors.length && plural(t.visitors.length, "visitante esperando uma palavra", "visitantes esperando uma palavra"),
  ].filter(Boolean);
  const when = meeting && meeting.date <= addDays(today, 7) ? `Encontro ${formatLongDay(meeting.date).toLowerCase()}, às ${meeting.time}.` : "";
  return [parts.length ? `${parts.join(", ")}.` : "", when].filter(Boolean).join(" ").replace(/^./, (c) => c.toUpperCase());
}

const isSunday = (key: string) => new Date(`${key}T12:00:00Z`).getUTCDay() === 0;

/**
 * No cron das 20h (ADR 0043 e 0046): todo dia, avisa o líder dos aniversários de hoje;
 * no domingo, manda o resumo da semana por notificação e, se o e-mail estiver ligado, por e-mail.
 */
export async function leaderDigests({ push, mail }: { push: boolean; mail: boolean }, today = dayKey()) {
  await connectDB();
  const leaders = await User.find({ role: "leader" }).select("name email meeting schedule").lean();
  let birthdays = 0;
  let digests = 0;
  for (const l of leaders) {
    const id = String(l._id);
    const todays = await upcomingBirthdays(id, today, 0);
    if (push && todays.length) {
      await notify([id], { title: `Hoje é aniversário de ${todays.map((b) => b.name.split(" ")[0]).join(" e ")}`, body: "Que tal mandar uma mensagem?", url: "/lider" });
      birthdays++;
    }
    if (!isSunday(today)) continue;
    const text = digestText(await getLeaderToday(id, today), nextMeeting(l, today), today);
    if (!text) continue;
    if (push) await notify([id], { title: "Sua semana no grupo", body: text, url: "/lider" });
    if (mail) {
      await sendMail({
        to: l.email,
        subject: "Sua semana no grupo",
        text: [`Olá, ${l.name.split(" ")[0]}!`, "", text, "", `Abra o painel: ${siteUrl()}/lider`].join("\n"),
      }).catch((error) => console.error("Falha ao enviar o resumo do líder", error));
    }
    digests++;
  }
  return { leaderBirthdays: birthdays, leaderDigests: digests };
}
