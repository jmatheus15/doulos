import { route } from "@/lib/api/handler";
import { markInboxSeen } from "@/lib/services/leader-today";

/** Tira um item (ou tudo, com { all: true }) da caixa "Para responder" (ADR 0041). */
export const PUT = route(({ user, body }) => markInboxSeen(user.id, body), { role: "leader" });
