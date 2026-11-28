import { route } from "@/lib/api/handler";
import { NotFoundError } from "@/lib/errors";
import { getDiscipleDetail } from "@/lib/services/group";

export const GET = route<{ id: string }>(
  async ({ user, params }) => (await getDiscipleDetail(user.id, params.id)) ?? Promise.reject(new NotFoundError("Discípulo não encontrado")),
  { role: "leader" },
);
