import { route } from "@/lib/api/handler";
import { addScheduleItem, getMeetingSchedule } from "@/lib/services/meeting";

/** Encontros fixos da semana, os dias das próximas 2 semanas e o encontro avulso (ADR 0049). */
export const GET = route(({ user }) => getMeetingSchedule(user.id), { role: "leader" });

/** Novo encontro fixo: { title?, weekday (0 = domingo), time, place }. */
export const POST = route(({ user, body }) => addScheduleItem(user.id, body), { role: "leader", status: 201 });
