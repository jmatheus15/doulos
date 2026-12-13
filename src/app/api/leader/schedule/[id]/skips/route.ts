import { route } from "@/lib/api/handler";
import { setScheduleSkip } from "@/lib/services/meeting";

/** "Não vai ter nesta semana": { date, skipped } (ADR 0049). */
export const PUT = route<{ id: string }>(({ user, params, body }) => setScheduleSkip(user.id, params.id, body), { role: "leader" });
