import { connectDB } from "@/lib/db";
import { BOOKS, chapterRef, type Book } from "@/lib/bible";
import { dayKey, diffDays } from "@/lib/dates";
import { parse, readingSchema } from "@/lib/validation";
import { User } from "@/models/User";
import type { GroupReading } from "@/types";

/** O líder do grupo de quem pede: o próprio líder, ou o líder do discípulo. null sem grupo. */
export async function groupLeader(userId: string) {
  await connectDB();
  const user = await User.findById(userId).select("role leader").lean();
  const leaderId = user?.role === "leader" ? user._id : user?.leader;
  return leaderId ? User.findById(leaderId).select("reading meeting schedule").lean() : null;
}

/** Leitura do grupo de quem pede: o líder vê a sua; o discípulo, a do líder dele. null se não houver. */
export async function getGroupReading(userId: string, today = dayKey()): Promise<GroupReading | null> {
  return toReading((await groupLeader(userId))?.reading, today);
}

type Stored = { passage?: string | null; book?: string | null; note?: string | null; since?: string | null } | null | undefined;

/** Passagem livre como está; no plano, o capítulo do dia. Plano terminado some (null). */
function toReading(r: Stored, today: string): GroupReading | null {
  const base = { note: r?.note ?? "", since: r?.since ?? "" };
  if (r?.book && r.book in BOOKS && r.since) {
    const book = r.book as Book;
    const total = BOOKS[book];
    const day = diffDays(r.since, today) + 1;
    return day <= total ? { ...base, passage: chapterRef(book, day), plan: { book, day, total } } : null;
  }
  return r?.passage ? { ...base, passage: r.passage, plan: null } : null;
}

/** O líder define a passagem ou o livro que o grupo lê (substitui a anterior). O plano começa hoje. */
export async function setGroupReading(leaderId: string, input: unknown): Promise<GroupReading> {
  const { passage, book, note } = parse(readingSchema, input);
  const reading = book ? { book, note, since: dayKey() } : { passage, note, since: dayKey() };
  await connectDB();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $set: { reading } });
  return toReading(reading, dayKey())!;
}

export async function clearGroupReading(leaderId: string): Promise<void> {
  await connectDB();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $unset: { reading: 1 } });
}
