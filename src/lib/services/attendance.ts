import { connectDB } from "@/lib/db";
import { dayKey } from "@/lib/dates";
import { ValidationError } from "@/lib/errors";
import { attendanceSchema, parse } from "@/lib/validation";
import { Attendance } from "@/models/Attendance";
import { User } from "@/models/User";
import type { AttendanceMeeting } from "@/types";

export const ATTENDANCE_HISTORY = 8;

/** O encontro marcado que já chegou (hoje ou antes), com a presença já marcada. null se não houver. */
export async function getAttendanceMeeting(leaderId: string): Promise<AttendanceMeeting | null> {
  await connectDB();
  const m = (await User.findById(leaderId).select("meeting").lean())?.meeting;
  if (!m?.date || !m.time || !m.place || m.date > dayKey()) return null;
  const doc = await Attendance.findOne({ leader: leaderId, date: m.date }).select("present summary").lean();
  return { date: m.date, time: m.time, place: m.place, present: (doc?.present ?? []).map(String), summary: doc?.summary ?? "" };
}

/** O líder marca quem foi ao encontro (substitui a lista daquela data). Só discípulos do próprio grupo. */
export async function setAttendance(leaderId: string, input: unknown): Promise<{ date: string; present: string[]; summary?: string }> {
  const { date, present, summary } = parse(attendanceSchema, input);
  const ids = [...new Set(present)];
  await connectDB();
  if ((await User.countDocuments({ _id: { $in: ids }, leader: leaderId, role: "disciple" })) !== ids.length) {
    throw new ValidationError("Lista de presença inválida"); // id de fora do grupo (IDOR)
  }
  // O registro do encontro só muda quando vem no corpo: marcar presença de novo não apaga o que foi escrito
  await Attendance.updateOne({ leader: leaderId, date }, { $set: { present: ids, ...(summary !== undefined && { summary }) } }, { upsert: true });
  return { date, present: ids, ...(summary !== undefined && { summary }) };
}

/** Últimos encontros com presença marcada, para a página do discípulo (quem chama já conferiu o grupo). */
export async function attendanceOf(leaderId: string, discipleId: string) {
  await connectDB();
  const list = await Attendance.find({ leader: leaderId }).sort({ date: -1 }).limit(ATTENDANCE_HISTORY).select("date present").lean();
  return list.map((a) => ({ date: a.date, present: a.present.map(String).includes(discipleId) }));
}
