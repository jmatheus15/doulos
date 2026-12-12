import { route } from "@/lib/api/handler";
import { addPrayerUpdate } from "@/lib/services/prayers";

/** O autor atualiza o pedido: { "text": "Minha avó saiu do hospital" }. */
export const POST = route<{ id: string }>(({ user, params, body }) => addPrayerUpdate(user.id, params.id, body), { role: "disciple", status: 201 });
