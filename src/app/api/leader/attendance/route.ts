import { route } from "@/lib/api/handler";
import { getAttendanceMeeting, setAttendance } from "@/lib/services/attendance";

/** Encontro que já chegou, com a presença marcada (null se não houver). */
export const GET = route(({ user }) => getAttendanceMeeting(user.id), { role: "leader" });

/** Marca a presença: { "date": "YYYY-MM-DD", "present": ["<id do discípulo>", ...] }. */
export const PUT = route(({ user, body }) => setAttendance(user.id, body), { role: "leader" });
