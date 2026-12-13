import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { notify } from "@/lib/services/notify";
import { parse, talkRequestSchema } from "@/lib/validation";
import { User } from "@/models/User";
import type { TalkRequest } from "@/types";

/**
 * "Quero conversar" (ADR 0042): o discípulo avisa o líder sem precisar explicar no app.
 * O recado opcional fica no painel do líder; a notificação não leva o recado (tela de bloqueio).
 */
export async function requestTalk(userId: string, input: unknown): Promise<TalkRequest> {
  const { note } = parse(talkRequestSchema, input);
  await connectDB();
  const me = await User.findOne({ _id: userId, role: "disciple", leader: { $exists: true } })
    .select("name leader talkRequest")
    .lean();
  if (!me) throw new ValidationError("Você não está em um grupo. Entre em um grupo para pedir uma conversa.");
  // Pedir de novo só troca o recado: mantém a hora do primeiro pedido e não repete o aviso
  const at = me.talkRequest?.at ?? new Date();
  await User.updateOne({ _id: userId }, { $set: { talkRequest: { at, note } } });
  if (!me.talkRequest) await notify([me.leader!], { title: `${me.name} quer conversar com você`, body: "Toque para ver no seu painel.", url: "/lider" });
  return { at: at.toISOString(), note };
}

/** O discípulo desiste do pedido. Idempotente. */
export async function cancelTalk(userId: string): Promise<void> {
  await connectDB();
  await User.updateOne({ _id: userId, role: "disciple" }, { $unset: { talkRequest: 1 } });
}

/** O líder conversou: o pedido sai do painel. Só discípulo do próprio grupo (IDOR → 404). */
export async function resolveTalk(leaderId: string, discipleId: unknown): Promise<void> {
  if (!isValidObjectId(discipleId)) throw new NotFoundError("Discípulo não encontrado");
  await connectDB();
  const res = await User.updateOne({ _id: discipleId, leader: leaderId, role: "disciple" }, { $unset: { talkRequest: 1 } });
  if (res.matchedCount !== 1) throw new NotFoundError("Discípulo não encontrado");
}
