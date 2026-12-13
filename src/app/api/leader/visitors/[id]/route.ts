import { route } from "@/lib/api/handler";
import { deleteVisitor, updateVisitor } from "@/lib/services/visitors";

/** { name?, invitedBy?, note?, status?, contacted?: true }. */
export const PATCH = route<{ id: string }>(({ user, params, body }) => updateVisitor(user.id, params.id, body), { role: "leader" });

export const DELETE = route<{ id: string }>(({ user, params }) => deleteVisitor(user.id, params.id), { role: "leader" });
