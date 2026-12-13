import { connectDB } from "@/lib/db";
import { ValidationError } from "@/lib/errors";
import { lastMeeting } from "@/lib/services/meeting";
import { attendanceVisitors, setVisitorsAt } from "@/lib/services/visitors";
import { attendanceSchema, parse } from "@/lib/validation";
import { Attendance } from "@/models/Attendance";
import { User } from "@/models/User";
import type { AttendanceMeeting } from "@/types";

export const ATTENDANCE_HISTORY = 8;

/** O encontro mais recente que já chegou (hoje ou antes, avulso ou fixo), com a presença já marcada. null se não houver. */
export async function getAttendanceMeeting(leaderId: string): Promise<AttendanceMeeting | null> {
  await connectDB();
  const m = lastMeeting(await User.findById(leaderId).select("meeting schedule").lean());
  if (!m) return null;
  const [doc, visitors] = await Promise.all([Attendance.findOne({ leader: leaderId, date: m.date }).select("present summary").lean(), attendanceVisitors(leaderId, m.date)]);
  return { ...m, present: (doc?.present ?? []).map(String), summary: doc?.summary ?? "", visitors };
}

/** O líder marca quem foi ao encontro (substitui a lista daquela data). Só discípulos do próprio grupo. */
export async function setAttendance(leaderId: string, input: unknown): Promise<{ date: string; present: string[]; summary?: string; visitors?: string[] }> {
  const { date, present, summary, visitors } = parse(attendanceSchema, input);
  const ids = [...new Set(present)];
  await connectDB();
  if ((await User.countDocuments({ _id: { $in: ids }, leader: leaderId, role: "disciple" })) !== ids.length) {
    throw new ValidationError("Lista de presença inválida"); // id de fora do grupo (IDOR)
  }
  // O registro do encontro só muda quando vem no corpo: marcar presença de novo não apaga o que foi escrito
  if (visitors) await setVisitorsAt(leaderId, date, [...new Set(visitors)]); // antes de gravar: lista inválida não grava nada
  await Attendance.updateOne({ leader: leaderId, date }, { $set: { present: ids, ...(summary !== undefined && { summary }) } }, { upsert: true });
  return { date, present: ids, ...(summary !== undefined && { summary }), ...(visitors && { visitors: [...new Set(visitors)] }) };
}

/** Últimos encontros com presença marcada, para a página do discípulo (quem chama já conferiu o grupo). */
export async function attendanceOf(leaderId: string, discipleId: string) {
  await connectDB();
  const list = await Attendance.find({ leader: leaderId }).sort({ date: -1 }).limit(ATTENDANCE_HISTORY).select("date present").lean();
  return list.map((a) => ({ date: a.date, present: a.present.map(String).includes(discipleId) }));
}
