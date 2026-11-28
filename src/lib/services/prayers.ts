import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { firstError, prayerSchema } from "@/lib/validation";
import { Prayer } from "@/models/Prayer";
import { User } from "@/models/User";
import type { ActionResult, GroupPrayerDTO, PrayerDTO, PrayerVisibility } from "@/types";

type Lean = { _id: unknown; user?: unknown; text: string; answered: boolean; createdAt: Date; visibility?: PrayerVisibility | null };

const toDTO = (p: Lean): PrayerDTO => ({
  id: String(p._id),
  text: p.text,
  answered: p.answered,
  createdAt: p.createdAt.toISOString(),
  visibility: p.visibility === "group" ? "group" : "leader",
});

const ORDER = { answered: 1, createdAt: -1 } as const;

export async function createPrayer(userId: string, input: unknown): Promise<ActionResult> {
  const parsed = prayerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  await connectDB();
  await Prayer.create({ user: userId, text: parsed.data.text, visibility: parsed.data.visibility });
  return { ok: true, message: parsed.data.visibility === "group" ? "Pedido compartilhado com o grupo" : "Pedido enviado só para o líder" };
}

export async function listPrayers(userId: string): Promise<PrayerDTO[]> {
  await connectDB();
  const list = await Prayer.find({ user: userId }).sort(ORDER).lean<Lean[]>();
  return list.map(toDTO);
}

/** Pedidos com autor. `filter` decide o que entra: o mural só recebe visibility "group". */
async function withAuthors(members: { _id: Types.ObjectId; name: string }[], filter: Record<string, unknown>, limit: number): Promise<GroupPrayerDTO[]> {
  const names = new Map(members.map((m) => [String(m._id), m.name]));
  const list = await Prayer.find({ user: { $in: members.map((m) => m._id) }, ...filter })
    .sort(ORDER)
    .limit(limit)
    .lean<Lean[]>();
  return list.map((p) => ({ ...toDTO(p), authorId: String(p.user), author: names.get(String(p.user)) ?? "" }));
}

/** Mural do grupo, visto por um discípulo: só pedidos marcados para o grupo, só do próprio grupo. */
export async function listGroupPrayers(discipleId: string, limit = 50): Promise<GroupPrayerDTO[]> {
  await connectDB();
  const me = await User.findById(discipleId).select("leader").lean();
  if (!me?.leader) return [];
  const members = await User.find({ leader: me.leader, role: "disciple" }).select("name").lean();
  return withAuthors(members, { visibility: "group" }, limit);
}

/** Todos os pedidos dos discípulos do líder (grupo e "só para o líder"). */
export async function listLeaderPrayers(leaderId: string, limit = 100): Promise<GroupPrayerDTO[]> {
  await connectDB();
  const members = await User.find({ leader: leaderId, role: "disciple" }).select("name").lean();
  return withAuthors(members, {}, limit);
}

// Toda consulta filtra por { _id, user }: ninguém altera pedido de outra pessoa (IDOR).
export async function togglePrayer(userId: string, id: unknown): Promise<boolean> {
  if (!isValidObjectId(id)) return false;
  await connectDB();
  const res = await Prayer.updateOne({ _id: id, user: userId }, [{ $set: { answered: { $not: "$answered" } } }], {
    updatePipeline: true,
  });
  return res.modifiedCount === 1;
}

export async function deletePrayer(userId: string, id: unknown): Promise<boolean> {
  if (!isValidObjectId(id)) return false;
  await connectDB();
  const res = await Prayer.deleteOne({ _id: id, user: userId });
  return res.deletedCount === 1;
}
