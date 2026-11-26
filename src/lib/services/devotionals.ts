import { connectDB } from "@/lib/db";
import { computeStreak, dayKey, lastDays } from "@/lib/dates";
import { devotionalSchema, firstError } from "@/lib/validation";
import { Devotional } from "@/models/Devotional";
import type { ActionResult, DevotionalDTO, DiscipleOverview } from "@/types";

type Lean = { _id: unknown; date: string; passage?: string | null; reflection: string };

export function toDTO(d: Lean): DevotionalDTO {
  return { id: String(d._id), date: d.date, passage: d.passage ?? "", reflection: d.reflection };
}

/** Cria ou atualiza o devocional de hoje do discípulo. */
export async function saveTodayDevotional(userId: string, input: unknown): Promise<ActionResult> {
  const parsed = devotionalSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: firstError(parsed.error) };
  const { passage, reflection } = parsed.data;

  await connectDB();
  await Devotional.updateOne(
    { user: userId, date: dayKey() },
    { $set: { passage, reflection } },
    { upsert: true },
  );
  return { ok: true, message: "Devocional registrado. Glória a Deus!" };
}

export async function getOverview(userId: string, historyLimit = 30): Promise<DiscipleOverview> {
  await connectDB();
  const all = await Devotional.find({ user: userId }).sort({ date: -1 }).lean<Lean[]>();
  const keys = all.map((d) => d.date);
  const today = dayKey();
  const todayDoc = all.find((d) => d.date === today);
  return {
    today: todayDoc ? toDTO(todayDoc) : null,
    streak: computeStreak(keys, today),
    week: lastDays(keys, 7, today),
    history: all.slice(0, historyLimit).map(toDTO),
  };
}
