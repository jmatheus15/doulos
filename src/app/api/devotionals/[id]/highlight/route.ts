import { route } from "@/lib/api/handler";
import { setHighlight } from "@/lib/services/devotionals";

/** Destaca a reflexão para a pauta do encontro (ADR 0045). */
export const PUT = route<{ id: string }>(({ user, params, body }) => setHighlight(user.id, params.id, body), { role: "leader" });
