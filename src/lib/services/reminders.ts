import type { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { addDays, dayKey } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { mailConfigured, sendMail, siteUrl } from "@/lib/mail";
import { notify, pushConfigured, sendPush } from "@/lib/services/notify";
import { parse, pushSubscriptionSchema, pushUnsubscribeSchema } from "@/lib/validation";
import { Devotional } from "@/models/Devotional";
import { PushSubscription } from "@/models/PushSubscription";
import { User } from "@/models/User";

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

/**
 * Chamado pelo cron da Vercel às 20h de Brasília: avisa os discípulos que ainda não fizeram o devocional hoje,
 * por notificação (ADR 0019) e, para quem pediu, por e-mail (ADR 0022). Cada canal só roda se estiver configurado.
 */
export async function sendDailyReminders() {
  const push = pushConfigured();
  const mail = mailConfigured();
  if (!push && !mail) throw new AppError("Nenhum canal de lembrete configurado", 503, "reminders_not_configured");

  await connectDB();
  const doneToday = await Devotional.distinct("user", { date: dayKey() });
  const pending = await User.find({ role: "disciple", _id: { $nin: doneToday } }).distinct("_id");
  return {
    pending: pending.length,
    ...(push ? await pushReminders(pending) : {}),
    ...(mail ? await emailReminders(pending) : {}),
    ...(push ? await meetingReminders() : {}),
  };
}

/** Véspera do encontro (ADR 0027): avisa o grupo inteiro, líder incluído. Roda no mesmo cron das 20h. */
async function meetingReminders() {
  const tomorrow = addDays(dayKey(), 1);
  const leaders = await User.find({ role: "leader", "meeting.date": tomorrow }).select("meeting").lean();
  for (const l of leaders) {
    const members = await User.find({ leader: l._id, role: "disciple" }).distinct("_id");
    await notify([l._id, ...members], { title: "Encontro amanhã", body: `Às ${l.meeting!.time}, em ${l.meeting!.place}.`, url: "/" });
  }
  return { meetings: leaders.length };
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
