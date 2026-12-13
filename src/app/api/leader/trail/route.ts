import { route } from "@/lib/api/handler";
import { getTrailEditor } from "@/lib/services/trail";

/** A trilha do grupo como o líder a edita: lições originais (adaptadas ou não) e lições novas (ADR 0033). */
export const GET = route(({ user }) => getTrailEditor(user.id), { role: "leader" });
