import type { Types } from "mongoose";
import * as webpush from "web-push";
import { connectDB } from "@/lib/db";
import { dayKey } from "@/lib/dates";
import { AppError } from "@/lib/errors";
import { mailConfigured, sendMail, siteUrl } from "@/lib/mail";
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

const pushConfigured = () => !!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);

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
  return { pending: pending.length, ...(push ? await pushReminders(pending) : {}), ...(mail ? await emailReminders(pending) : {}) };
}

/** Inscrições que o serviço de push diz não existirem mais (404/410) são apagadas. */
async function pushReminders(pending: Types.ObjectId[]) {
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: subject } = process.env;
  webpush.setVapidDetails(subject!, pub!, priv!);
  const subs = await PushSubscription.find({ user: { $in: pending } }).lean();

  const payload = JSON.stringify(REMINDER);
  const results = await Promise.allSettled(subs.map((s) => webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys! }, payload)));

  const gone = subs.filter((_, i) => {
    const r = results[i];
    return r.status === "rejected" && [404, 410].includes((r.reason as { statusCode?: number }).statusCode ?? 0);
  });
  if (gone.length) await PushSubscription.deleteMany({ _id: { $in: gone.map((s) => s._id) } });

  const sent = results.filter((r) => r.status === "fulfilled").length;
  return { subscriptions: subs.length, sent, removed: gone.length, failed: subs.length - sent - gone.length };
}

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
