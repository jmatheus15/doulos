import { publicRoute } from "@/lib/api/handler";
import { resetPassword } from "@/lib/services/password-reset";

/** Cria a nova senha com o token do e-mail. */
export const POST = publicRoute(({ body }) => resetPassword(body));
