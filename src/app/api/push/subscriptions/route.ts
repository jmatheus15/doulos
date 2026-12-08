import { route } from "@/lib/api/handler";
import { subscribePush, unsubscribePush } from "@/lib/services/reminders";

/** Ativa o lembrete diário neste aparelho (corpo: a PushSubscription do navegador). */
export const POST = route(({ user, body }) => subscribePush(user.id, body), { role: "disciple" });

/** Desativa neste aparelho (corpo: { endpoint }). */
export const DELETE = route(({ user, body }) => unsubscribePush(user.id, body), { role: "disciple" });
