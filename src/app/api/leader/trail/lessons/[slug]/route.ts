import { route } from "@/lib/api/handler";
import { deleteTrailLesson, saveTrailLesson } from "@/lib/services/trail";

/** Adapta uma lição original ou edita uma lição nova: { title, passage, text, question }. */
export const PUT = route<{ slug: string }>(({ user, params, body }) => saveTrailLesson(user.id, params.slug, body), { role: "leader" });

/** Lição original volta ao texto original; lição nova sai da trilha. */
export const DELETE = route<{ slug: string }>(({ user, params }) => deleteTrailLesson(user.id, params.slug), { role: "leader" });
