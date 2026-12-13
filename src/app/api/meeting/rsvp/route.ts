import { route } from "@/lib/api/handler";
import { setRsvp } from "@/lib/services/rsvp";

/** "Vou" ou "Não vou" no encontro: { date, going } (ADR 0052). Só discípulo. */
export const PUT = route(({ user, body }) => setRsvp(user.id, body), { role: "disciple" });
