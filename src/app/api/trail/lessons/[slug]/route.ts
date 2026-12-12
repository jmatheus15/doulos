import { route } from "@/lib/api/handler";
import { NotFoundError } from "@/lib/errors";
import { completeLesson, getLesson } from "@/lib/services/trail";

export const GET = route<{ slug: string }>(
  async ({ user, params }) => (await getLesson(user.id, params.slug)) ?? Promise.reject(new NotFoundError("Lição não encontrada")),
  { role: "disciple" },
);

/** Conclui a lição respondendo a pergunta: { "answer": "..." }. Responder de novo edita. */
export const PUT = route<{ slug: string }>(({ user, params, body }) => completeLesson(user.id, params.slug, body), { role: "disciple" });
