import { route } from "@/lib/api/handler";
import { setVisitorVisit } from "@/lib/services/visitors";

/** O visitante veio (ou não) num dia: { date, came }. */
export const PUT = route<{ id: string }>(({ user, params, body }) => setVisitorVisit(user.id, params.id, body), { role: "leader" });
