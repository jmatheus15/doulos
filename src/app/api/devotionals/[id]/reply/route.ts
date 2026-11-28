import { route } from "@/lib/api/handler";
import { replyToDevotional } from "@/lib/services/devotionals";

export const PUT = route<{ id: string }>(({ user, params, body }) => replyToDevotional(user.id, params.id, body), { role: "leader" });
