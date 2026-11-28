import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { computeStreak, dayKey, lastDays } from "@/lib/dates";
import { devotionalSchema, firstError, replySchema } from "@/lib/validation";
import { Devotional } from "@/models/Devotional";
import { User } from "@/models/User";
import type { ActionResult, DevotionalDTO, DiscipleOverview } from "@/types";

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

/** Visão do líder: reflexão privada não sai do servidor, só a data (conta para a streak). */
const forLeader = (d: DevotionalDTO): DevotionalDTO => (d.private ? { ...d, passage: "", reflection: "" } : d);

/** Cria ou atualiza o devocional de hoje do discípulo. */
export async function saveTodayDevotional(userId: string, input: unknown): Promise<ActionResult> {
  const parsed = devotionalSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const { passage, reflection, private: isPrivate } = parsed.data;

  await connectDB();
  await Devotional.updateOne(
    { user: userId, date: dayKey() },
    { $set: { passage, reflection, private: isPrivate } },
    { upsert: true },
  );
  return { ok: true, message: "Devocional registrado. Glória a Deus!" };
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
  };
}

/** Só devolve o devocional se for de um discípulo deste líder e não for privado (evita IDOR). */
async function leaderDevotional(leaderId: string, devotionalId: unknown) {
  if (!isValidObjectId(devotionalId)) return null;
  await connectDB();
  const dev = await Devotional.findById(devotionalId).select("user private");
  if (!dev || dev.private) return null;
  const owns = await User.exists({ _id: dev.user, leader: leaderId, role: "disciple" });
  return owns ? dev : null;
}

export async function replyToDevotional(leaderId: string, devotionalId: unknown, input: unknown): Promise<ActionResult> {
  const parsed = replySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const dev = await leaderDevotional(leaderId, devotionalId);
  if (!dev) return { ok: false, message: "Devocional não encontrado" };
  await Devotional.updateOne({ _id: dev._id }, { reply: parsed.data.reply });
  return { ok: true, message: "Resposta enviada" };
}

export async function toggleAmen(leaderId: string, devotionalId: unknown): Promise<boolean> {
  const dev = await leaderDevotional(leaderId, devotionalId);
  if (!dev) return false;
  await Devotional.updateOne({ _id: dev._id }, [{ $set: { amen: { $not: "$amen" } } }], { updatePipeline: true });
  return true;
}
