import { route } from "@/lib/api/handler";
import { getTrail } from "@/lib/services/trail";

/** Trilha de discipulado com o progresso de quem pede. */
export const GET = route(({ user }) => getTrail(user.id), { role: "disciple" });
