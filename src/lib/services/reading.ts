import { connectDB } from "@/lib/db";
import { dayKey } from "@/lib/dates";
import { parse, readingSchema } from "@/lib/validation";
import { User } from "@/models/User";
import type { GroupReading } from "@/types";

/** O líder do grupo de quem pede: o próprio líder, ou o líder do discípulo. null sem grupo. */
export async function groupLeader(userId: string) {
  await connectDB();
  const user = await User.findById(userId).select("role leader").lean();
  const leaderId = user?.role === "leader" ? user._id : user?.leader;
  return leaderId ? User.findById(leaderId).select("reading meeting").lean() : null;
}

/** Leitura do grupo de quem pede: o líder vê a sua; o discípulo, a do líder dele. null se não houver. */
export async function getGroupReading(userId: string): Promise<GroupReading | null> {
  const r = (await groupLeader(userId))?.reading;
  return r?.passage ? { passage: r.passage, note: r.note ?? "", since: r.since ?? "" } : null;
}

/** O líder define a passagem que o grupo lê (substitui a anterior). */
export async function setGroupReading(leaderId: string, input: unknown): Promise<GroupReading> {
  const { passage, note } = parse(readingSchema, input);
  const reading = { passage, note, since: dayKey() };
  await connectDB();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $set: { reading } });
  return reading;
}

export async function clearGroupReading(leaderId: string): Promise<void> {
  await connectDB();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $unset: { reading: 1 } });
}
