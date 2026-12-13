import { route } from "@/lib/api/handler";
import { addVisit, getVisitsPanel } from "@/lib/services/visits";

/** Visitas às casas dos discípulos (ADR 0050): agenda, feitas e quem está há mais tempo sem visita. */
export const GET = route(({ user }) => getVisitsPanel(user.id), { role: "leader" });

/** Agenda ou registra uma visita: { disciple, date, time?, note? }. */
export const POST = route(({ user, body }) => addVisit(user.id, body), { role: "leader", status: 201 });
