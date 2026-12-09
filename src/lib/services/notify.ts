import type { Types } from "mongoose";
import * as webpush from "web-push";
import { connectDB } from "@/lib/db";
import { PushSubscription } from "@/models/PushSubscription";

export type PushPayload = { title: string; body: string; url: string };

export const pushConfigured = () => !!(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);

/**
 * Manda uma notificação para todos os aparelhos dessas pessoas (ADR 0019 e 0027).
 * Inscrições que o serviço de push diz não existirem mais (404/410) são apagadas.
 */
export type UserRef = string | Types.ObjectId;

export async function sendPush(userIds: UserRef[], payload: PushPayload) {
  const { NEXT_PUBLIC_VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: subject } = process.env;
  webpush.setVapidDetails(subject!, pub!, priv!);
  await connectDB();
  const subs = await PushSubscription.find({ user: { $in: userIds } }).lean();

  const body = JSON.stringify(payload);
  const results = await Promise.allSettled(subs.map((s) => webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys! }, body)));

  const gone = subs.filter((_, i) => {
    const r = results[i];
    return r.status === "rejected" && [404, 410].includes((r.reason as { statusCode?: number }).statusCode ?? 0);
  });
  if (gone.length) await PushSubscription.deleteMany({ _id: { $in: gone.map((s) => s._id) } });

  const sent = results.filter((r) => r.status === "fulfilled").length;
  return { subscriptions: subs.length, sent, removed: gone.length, failed: subs.length - sent - gone.length };
}

/**
 * Aviso de cuidado (resposta do líder, alguém orando, pedido novo) logo depois da ação (ADR 0027).
 * Nunca falha a ação que o disparou: sem push configurado ou com erro, só registra e segue.
 * O texto não leva conteúdo privado: a notificação aparece na tela de bloqueio.
 */
export async function notify(userIds: UserRef[], payload: PushPayload): Promise<void> {
  if (!pushConfigured() || userIds.length === 0) return;
  try {
    await sendPush(userIds, payload);
  } catch (error) {
    console.error("Falha ao enviar aviso", error);
  }
}
