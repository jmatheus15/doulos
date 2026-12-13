import { route } from "@/lib/api/handler";
import { cancelTalk, requestTalk } from "@/lib/services/talk";

/** "Quero conversar" (ADR 0042): o discípulo pede uma conversa ao líder, ou desiste. */
export const PUT = route(({ user, body }) => requestTalk(user.id, body), { role: "disciple" });
export const DELETE = route(({ user }) => cancelTalk(user.id), { role: "disciple" });
