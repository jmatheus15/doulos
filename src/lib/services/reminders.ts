import * as webpush from "web-push";
import { connectDB } from "@/lib/db";
import { dayKey } from "@/lib/dates";
import { AppError } from "@/lib/errors";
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
 * Chamado pelo cron da Vercel às 20h de Brasília: avisa os discípulos que ainda não fizeram o devocional hoje.
 * Inscrições que o serviço de push diz não existirem mais (404/410) são apagadas.
 */
export async function sendDailyReminders() {
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: subject } = process.env;
  if (!pub || !priv || !subject) throw new AppError("Chaves de notificação não configuradas", 503, "push_not_configured");
  webpush.setVapidDetails(subject, pub, priv);

  await connectDB();
  const doneToday = await Devotional.distinct("user", { date: dayKey() });
  const pending = await User.find({ role: "disciple", _id: { $nin: doneToday } }).distinct("_id");
  const subs = await PushSubscription.find({ user: { $in: pending } }).lean();

  const payload = JSON.stringify(REMINDER);
  const results = await Promise.allSettled(subs.map((s) => webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys! }, payload)));

  const gone = subs.filter((_, i) => {
    const r = results[i];
    return r.status === "rejected" && [404, 410].includes((r.reason as { statusCode?: number }).statusCode ?? 0);
  });
  if (gone.length) await PushSubscription.deleteMany({ _id: { $in: gone.map((s) => s._id) } });

  const sent = results.filter((r) => r.status === "fulfilled").length;
  return { pending: pending.length, subscriptions: subs.length, sent, removed: gone.length, failed: subs.length - sent - gone.length };
}
