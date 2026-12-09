import { route } from "@/lib/api/handler";
import { setPraying } from "@/lib/services/prayers";

/** "Estou orando por você": { "praying": true | false }. */
export const PUT = route<{ id: string }>(({ user, params, body }) => setPraying(user.id, params.id, body));
