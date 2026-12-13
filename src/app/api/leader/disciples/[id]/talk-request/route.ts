import { route } from "@/lib/api/handler";
import { resolveTalk } from "@/lib/services/talk";

/** O líder conversou com o discípulo: o pedido sai do painel (ADR 0042). */
export const DELETE = route<{ id: string }>(({ user, params }) => resolveTalk(user.id, params.id), { role: "leader" });
