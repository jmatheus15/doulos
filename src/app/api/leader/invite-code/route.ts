import { route } from "@/lib/api/handler";
import { regenerateInviteCode } from "@/lib/services/group";

/** Gera um código novo; o antigo para de funcionar. */
export const POST = route(({ user }) => regenerateInviteCode(user.id), { role: "leader" });
