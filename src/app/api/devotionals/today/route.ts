import { route } from "@/lib/api/handler";
import { saveTodayDevotional } from "@/lib/services/devotionals";

/** Cria ou atualiza o devocional de hoje (idempotente). */
export const PUT = route(({ user, body }) => saveTodayDevotional(user.id, body), { role: "disciple" });
