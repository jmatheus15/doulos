import { publicRoute } from "@/lib/api/handler";
import { requestPasswordReset } from "@/lib/services/password-reset";

/** Pede o link de nova senha. Sempre 204, exista ou não a conta. */
export const POST = publicRoute(({ body }) => requestPasswordReset(body));
