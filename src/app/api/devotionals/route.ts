import { route } from "@/lib/api/handler";
import { getOverview } from "@/lib/services/devotionals";

/** Hoje, sequência, últimos 7 dias e diário do discípulo logado. */
export const GET = route(({ user }) => getOverview(user.id), { role: "disciple" });
