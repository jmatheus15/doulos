import { route } from "@/lib/api/handler";
import { clearGroupMeeting, setGroupMeeting } from "@/lib/services/meeting";

export const PUT = route(({ user, body }) => setGroupMeeting(user.id, body), { role: "leader" });

export const DELETE = route(({ user }) => clearGroupMeeting(user.id), { role: "leader" });
