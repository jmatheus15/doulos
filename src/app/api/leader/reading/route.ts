import { route } from "@/lib/api/handler";
import { clearGroupReading, setGroupReading } from "@/lib/services/reading";

export const PUT = route(({ user, body }) => setGroupReading(user.id, body), { role: "leader" });

export const DELETE = route(({ user }) => clearGroupReading(user.id), { role: "leader" });
