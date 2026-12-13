import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { computeStreak, dayKey, lastDays } from "@/lib/dates";
import { NotFoundError } from "@/lib/errors";
import { getOverview } from "@/lib/services/devotionals";
import { attendanceOf } from "@/lib/services/attendance";
import { getTimeline } from "@/lib/services/journey";
import { listNotes } from "@/lib/services/notes";
import { listPrayers } from "@/lib/services/prayers";
import { getTrailProgress } from "@/lib/services/trail";
import { newInviteCode } from "@/lib/services/users";
import { Devotional } from "@/models/Devotional";
import { Attendance } from "@/models/Attendance";
import { Note } from "@/models/Note";
import { Rsvp } from "@/models/Rsvp";
import { User } from "@/models/User";
import { Visit } from "@/models/Visit";
import type { DiscipleDetail, DiscipleSummary } from "@/types";

export async function getLeaderDashboard(leaderId: string) {
  await connectDB();
  const leader = await User.findById(leaderId).select("inviteCode").lean();
  const disciples = await User.find({ leader: leaderId, role: "disciple" }).select("name").sort({ name: 1 }).lean();
  const devs = await Devotional.find({ user: { $in: disciples.map((d) => d._id) } })
    .select("user date")
    .lean();

  const byUser = new Map<string, string[]>();
  for (const d of devs) {
    const k = String(d.user);
    byUser.set(k, [...(byUser.get(k) ?? []), d.date]);
  }

  const today = dayKey();
  const summaries: DiscipleSummary[] = disciples.map((d) => {
    const keys = byUser.get(String(d._id)) ?? [];
    const s = computeStreak(keys, today);
    return {
      id: String(d._id),
      name: d.name,
      doneToday: s.doneToday,
      streak: s.current,
      lastDate: keys.length ? keys.sort().at(-1)! : null,
      week: lastDays(keys, 7, today).map((d) => d.done),
    };
  });

  return { inviteCode: leader?.inviteCode ?? "", disciples: summaries };
}

/** Só devolve o discípulo se ele pertencer a este líder; caso contrário null (evita IDOR). */
export async function getDiscipleDetail(leaderId: string, discipleId: unknown): Promise<DiscipleDetail | null> {
  if (!isValidObjectId(discipleId)) return null;
  await connectDB();
  const disciple = await User.findOne({ _id: discipleId, leader: leaderId, role: "disciple" })
    .select("name email birthDate talkRequest journey")
    .lean();
  if (!disciple) return null;
  const id = String(disciple._id);
  const [overview, prayers, notes, trail, attendance, timeline] = await Promise.all([
    getOverview(id, 30, "leader"),
    listPrayers(id),
    listNotes(leaderId, id),
    getTrailProgress(leaderId, id),
    attendanceOf(leaderId, id),
    getTimeline(leaderId, id),
  ]);
  return {
    name: disciple.name,
    email: disciple.email,
    prayers,
    notes,
    trail,
    attendance,
    birthDate: disciple.birthDate ?? null,
    talkRequest: disciple.talkRequest ? { at: disciple.talkRequest.at.toISOString(), note: disciple.talkRequest.note ?? "" } : null,
    journey: disciple.journey ?? [],
    timeline,
    ...overview,
  };
}

/**
 * Tira o discípulo do grupo. Os devocionais e pedidos continuam dele; ele pode entrar em outro grupo.
 * As anotações do líder sobre ele são apagadas: a relação acabou (ADR 0021).
 */
export async function removeDisciple(leaderId: string, discipleId: unknown): Promise<void> {
  if (!isValidObjectId(discipleId)) throw new NotFoundError("Discípulo não encontrado");
  await connectDB();
  const res = await User.updateOne({ _id: discipleId, leader: leaderId, role: "disciple" }, { $unset: { leader: 1, talkRequest: 1 } });
  if (res.matchedCount !== 1) throw new NotFoundError("Discípulo não encontrado");
  await Note.deleteMany({ leader: leaderId, disciple: String(discipleId) });
  await Visit.deleteMany({ leader: leaderId, disciple: String(discipleId) });
  await Rsvp.deleteMany({ leader: leaderId, user: String(discipleId) });
  await Attendance.updateMany({ leader: leaderId }, { $pull: { present: String(discipleId) } });
}

/** Novo código de convite: o antigo deixa de funcionar na hora (código vazado). */
export async function regenerateInviteCode(leaderId: string): Promise<{ inviteCode: string }> {
  await connectDB();
  const inviteCode = newInviteCode();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $set: { inviteCode } });
  return { inviteCode };
}
