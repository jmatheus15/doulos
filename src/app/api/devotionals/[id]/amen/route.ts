import { route } from "@/lib/api/handler";
import { setAmen } from "@/lib/services/devotionals";

export const PUT = route<{ id: string }>(({ user, params, body }) => setAmen(user.id, params.id, body), { role: "leader" });
