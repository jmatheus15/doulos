import { route } from "@/lib/api/handler";
import { createTrailLesson } from "@/lib/services/trail";

/** Cria uma lição nova: { stage, title, passage, text: ["parágrafo", ...], question }. */
export const POST = route(({ user, body }) => createTrailLesson(user.id, body), { role: "leader", status: 201 });
