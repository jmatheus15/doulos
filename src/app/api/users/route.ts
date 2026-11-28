import { publicRoute } from "@/lib/api/handler";
import { registerUser } from "@/lib/services/users";

/** Cadastro. Discípulo precisa de inviteCode do líder. */
export const POST = publicRoute(({ body }) => registerUser(body), { status: 201 });
