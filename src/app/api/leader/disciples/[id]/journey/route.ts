import { route } from "@/lib/api/handler";
import { setJourneyStep } from "@/lib/services/journey";

/** Marca ou tira (date "") uma etapa da jornada do discípulo (ADR 0044). */
export const PUT = route<{ id: string }>(({ user, params, body }) => setJourneyStep(user.id, params.id, body), { role: "leader" });
