import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { computeStreak, dayKey, lastDays, yearDays } from "@/lib/dates";
import { NotFoundError } from "@/lib/errors";
import { notify } from "@/lib/services/notify";
import { amenSchema, devotionalSchema, parse, replySchema } from "@/lib/validation";
import { Devotional } from "@/models/Devotional";
import { User } from "@/models/User";
import type { DevotionalDTO, DiscipleOverview } from "@/types";

type Lean = {
  _id: unknown;
  date: string;
  passage?: string | null;
  reflection: string;
  private?: boolean | null;
  reply?: string | null;
  amen?: boolean | null;
};

export function toDTO(d: Lean): DevotionalDTO {
  return {
    id: String(d._id),
    date: d.date,
    passage: d.passage ?? "",
    reflection: d.reflection,
    private: !!d.private,
    reply: d.reply ?? "",
    amen: !!d.amen,
  };
}

/** Visão do líder: reflexão privada não sai do servidor, só a data (conta para a sequência). */
const forLeader = (d: DevotionalDTO): DevotionalDTO => (d.private ? { ...d, passage: "", reflection: "" } : d);

/** Cria ou atualiza o devocional de hoje do discípulo e devolve como ficou. */
export async function saveTodayDevotional(userId: string, input: unknown): Promise<DevotionalDTO> {
  const { passage, reflection, private: isPrivate } = parse(devotionalSchema, input);
  await connectDB();
  const doc = await Devotional.findOneAndUpdate(
    { user: userId, date: dayKey() },
    { $set: { passage, reflection, private: isPrivate } },
    { upsert: true, returnDocument: "after" },
  ).lean<Lean>();
  return toDTO(doc!);
}

export async function getOverview(userId: string, historyLimit = 30, viewer: "self" | "leader" = "self"): Promise<DiscipleOverview> {
  await connectDB();
  const all = await Devotional.find({ user: userId }).sort({ date: -1 }).lean<Lean[]>();
  const keys = all.map((d) => d.date);
  const today = dayKey();
  const todayDoc = all.find((d) => d.date === today);
  const map = viewer === "leader" ? (d: Lean) => forLeader(toDTO(d)) : toDTO;
  return {
    today: todayDoc ? map(todayDoc) : null,
    streak: computeStreak(keys, today),
    week: lastDays(keys, 7, today),
    history: all.slice(0, historyLimit).map(map),
    year: yearDays(keys, today),
  };
}

/**
 * O devocional só "existe" para o líder se for de um discípulo dele e não for privado.
 * Qualquer outro caso responde 404, sem revelar se o id existe (IDOR).
 */
async function leaderDevotionalId(leaderId: string, devotionalId: unknown) {
  if (!isValidObjectId(devotionalId)) throw new NotFoundError("Devocional não encontrado");
  await connectDB();
  const dev = await Devotional.findById(devotionalId).select("user private").lean();
  const owns = dev && !dev.private && (await User.exists({ _id: dev.user, leader: leaderId, role: "disciple" }));
  if (!owns) throw new NotFoundError("Devocional não encontrado");
  return dev._id;
}

/** Grava a resposta/amém e avisa o discípulo no celular (ADR 0027). `action` vazio: sem aviso (amém retirado). */
async function updateAsLeader(leaderId: string, devotionalId: unknown, set: Partial<Pick<DevotionalDTO, "reply" | "amen">>, action?: string) {
  const id = await leaderDevotionalId(leaderId, devotionalId);
  const doc = await Devotional.findByIdAndUpdate(id, { $set: set }, { returnDocument: "after" }).lean<Lean & { user: unknown }>();
  if (action) {
    const leader = await User.findById(leaderId).select("name").lean();
    await notify([String(doc!.user)], { title: `${leader?.name ?? "Seu líder"} ${action}`, body: "Toque para ver no seu diário.", url: "/discipulo/diario" });
  }
  return toDTO(doc!);
}

export async function replyToDevotional(leaderId: string, devotionalId: unknown, input: unknown): Promise<DevotionalDTO> {
  const { reply } = parse(replySchema, input);
  return updateAsLeader(leaderId, devotionalId, { reply }, "respondeu sua reflexão");
}

export async function setAmen(leaderId: string, devotionalId: unknown, input: unknown): Promise<DevotionalDTO> {
  const { amen } = parse(amenSchema, input);
  return updateAsLeader(leaderId, devotionalId, { amen }, amen ? "disse amém à sua reflexão" : undefined);
}
