import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { answeredSchema, parse, prayerSchema } from "@/lib/validation";
import { Prayer } from "@/models/Prayer";
import { User } from "@/models/User";
import type { GroupPrayerDTO, PrayerDTO, PrayerVisibility } from "@/types";

type Lean = { _id: unknown; user?: unknown; text: string; answered: boolean; createdAt: Date; visibility?: PrayerVisibility | null };

const toDTO = (p: Lean): PrayerDTO => ({
  id: String(p._id),
  text: p.text,
  answered: p.answered,
  createdAt: p.createdAt.toISOString(),
  visibility: p.visibility === "group" ? "group" : "leader",
});

const ORDER = { answered: 1, createdAt: -1 } as const;

export async function createPrayer(userId: string, input: unknown): Promise<PrayerDTO> {
  const { text, visibility } = parse(prayerSchema, input);
  await connectDB();
  const doc = await Prayer.create({ user: userId, text, visibility });
  return toDTO(doc.toObject());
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

// Toda alteração filtra por { _id, user }: pedido de outra pessoa responde 404 (IDOR).
const notFound = () => new NotFoundError("Pedido não encontrado");

export async function setPrayerAnswered(userId: string, id: unknown, input: unknown): Promise<PrayerDTO> {
  const { answered } = parse(answeredSchema, input);
  if (!isValidObjectId(id)) throw notFound();
  await connectDB();
  const doc = await Prayer.findOneAndUpdate({ _id: id, user: userId }, answered ? { $set: { answered, answeredAt: new Date() } } : { $set: { answered }, $unset: { answeredAt: 1 } }, { returnDocument: "after" }).lean<Lean>();
  if (!doc) throw notFound();
  return toDTO(doc);
}

export async function deletePrayer(userId: string, id: unknown): Promise<void> {
  if (!isValidObjectId(id)) throw notFound();
  await connectDB();
  const res = await Prayer.deleteOne({ _id: id, user: userId });
  if (res.deletedCount !== 1) throw notFound();
}
