import { route } from "@/lib/api/handler";
import { subscribePush, unsubscribePush } from "@/lib/services/reminders";

/** Ativa as notificações neste aparelho (corpo: a PushSubscription do navegador). Discípulo e líder (ADR 0027). */
export const POST = route(({ user, body }) => subscribePush(user.id, body));

/** Desativa neste aparelho (corpo: { endpoint }). */
export const DELETE = route(({ user, body }) => unsubscribePush(user.id, body));
