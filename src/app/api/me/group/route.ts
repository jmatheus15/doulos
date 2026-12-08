import { route } from "@/lib/api/handler";
import { joinGroup } from "@/lib/services/users";

/** Discípulo entra ou troca de grupo com o código de convite do líder. */
export const PUT = route(({ user, body }) => joinGroup(user.id, body), { role: "disciple" });
