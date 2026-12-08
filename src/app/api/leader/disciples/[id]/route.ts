import { route } from "@/lib/api/handler";
import { NotFoundError } from "@/lib/errors";
import { getDiscipleDetail, removeDisciple } from "@/lib/services/group";

export const GET = route<{ id: string }>(
  async ({ user, params }) => (await getDiscipleDetail(user.id, params.id)) ?? Promise.reject(new NotFoundError("Discípulo não encontrado")),
  { role: "leader" },
);

/** Tira o discípulo do grupo (os dados continuam dele). */
export const DELETE = route<{ id: string }>(({ user, params }) => removeDisciple(user.id, params.id), { role: "leader" });
