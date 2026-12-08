import { route } from "@/lib/api/handler";
import { getWeeklySummary } from "@/lib/services/summary";

/** Resumo dos últimos 7 dias do grupo. */
export const GET = route(({ user }) => getWeeklySummary(user.id), { role: "leader" });
