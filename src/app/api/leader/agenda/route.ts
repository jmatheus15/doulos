import { route } from "@/lib/api/handler";
import { getMeetingAgenda } from "@/lib/services/meeting";

/** Pauta do próximo encontro, só para o líder (ADR 0045). */
export const GET = route(({ user }) => getMeetingAgenda(user.id), { role: "leader" });
