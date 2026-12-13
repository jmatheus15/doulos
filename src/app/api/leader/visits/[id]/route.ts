import { route } from "@/lib/api/handler";
import { deleteVisit, updateVisit } from "@/lib/services/visits";

/** { date?, time?, note? }. */
export const PATCH = route<{ id: string }>(({ user, params, body }) => updateVisit(user.id, params.id, body), { role: "leader" });

export const DELETE = route<{ id: string }>(({ user, params }) => deleteVisit(user.id, params.id), { role: "leader" });
