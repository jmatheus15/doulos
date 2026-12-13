import { route } from "@/lib/api/handler";
import { reportClientError } from "@/lib/services/monitoring";

/** O navegador relata um erro inesperado da tela: { message, path, digest? }. Só com login (ADR 0035). */
export const POST = route(({ body }) => reportClientError(body));
