import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { firstError, prayerSchema } from "@/lib/validation";
import { Prayer } from "@/models/Prayer";
import type { ActionResult, PrayerDTO } from "@/types";

type Lean = { _id: unknown; text: string; answered: boolean; createdAt: Date };

const toDTO = (p: Lean): PrayerDTO => ({
  id: String(p._id),
  text: p.text,
  answered: p.answered,
  createdAt: p.createdAt.toISOString(),
});

export async function createPrayer(userId: string, input: unknown): Promise<ActionResult> {
  const parsed = prayerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  await connectDB();
  await Prayer.create({ user: userId, text: parsed.data.text });
  return { ok: true, message: "Pedido adicionado" };
}

export async function listPrayers(userId: string): Promise<PrayerDTO[]> {
  await connectDB();
  const list = await Prayer.find({ user: userId }).sort({ answered: 1, createdAt: -1 }).lean<Lean[]>();
  return list.map(toDTO);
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
