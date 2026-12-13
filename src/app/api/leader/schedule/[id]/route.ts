import { route } from "@/lib/api/handler";
import { removeScheduleItem, updateScheduleItem } from "@/lib/services/meeting";

export const PUT = route<{ id: string }>(({ user, params, body }) => updateScheduleItem(user.id, params.id, body), { role: "leader" });

export const DELETE = route<{ id: string }>(({ user, params }) => removeScheduleItem(user.id, params.id), { role: "leader" });
