import { connectDB } from "@/lib/db";
import { dayKey } from "@/lib/dates";
import { groupLeader } from "@/lib/services/reading";
import { meetingSchema, parse } from "@/lib/validation";
import { User } from "@/models/User";
import type { GroupMeeting } from "@/types";

/** Próximo encontro do grupo de quem pede (ADR 0026). Encontro que já passou some sozinho: null. */
export async function getGroupMeeting(userId: string): Promise<GroupMeeting | null> {
  const m = (await groupLeader(userId))?.meeting;
  return m?.date && m.time && m.place && m.date >= dayKey() ? { date: m.date, time: m.time, place: m.place } : null;
}

/** O líder marca o próximo encontro (substitui o anterior). */
export async function setGroupMeeting(leaderId: string, input: unknown): Promise<GroupMeeting> {
  const meeting = parse(meetingSchema, input);
  await connectDB();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $set: { meeting } });
  return meeting;
}

export async function clearGroupMeeting(leaderId: string): Promise<void> {
  await connectDB();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $unset: { meeting: 1 } });
}
