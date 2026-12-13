import { route } from "@/lib/api/handler";
import { getGroupTrend } from "@/lib/services/report";

/** Constância e presença do grupo nas últimas 12 semanas (ADR 0047). */
export const GET = route(({ user }) => getGroupTrend(user.id), { role: "leader" });
