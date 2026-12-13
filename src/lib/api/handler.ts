import { timingSafeEqual } from "node:crypto";
import { AppError, ForbiddenError, UnauthorizedError, UnsupportedMediaTypeError, ValidationError } from "@/lib/errors";
import { getCurrentUser } from "@/lib/session";
import { reportError } from "@/lib/services/monitoring";
import type { Role, SessionUser } from "@/types";

type Ctx<P> = { params: Promise<P> };
type Args<P, U> = { req: Request; user: U; params: P; body: unknown };
type Options = { role?: Role; status?: number };

const WITH_BODY = new Set(["POST", "PUT", "PATCH", "DELETE"]); // DELETE pode levar a senha (apagar a conta)

export async function errorResponse(error: unknown, where = "/api") {
  if (error instanceof AppError) {
    return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status });
  }
  console.error(error);
  await reportError(error, { source: "server", where }); // nunca lança (ADR 0035)
  // Nada do erro interno vai para o cliente
  return Response.json({ error: { code: "internal_error", message: "Erro interno. Tente de novo." } }, { status: 500 });
}

async function readBody(req: Request) {
  if (!WITH_BODY.has(req.method)) return undefined;
  const type = req.headers.get("content-type");
  if (!type) return undefined; // sem corpo (ex.: POST /api/leader/invite-code)
  // Só JSON: um formulário HTML de outro site sempre manda outro Content-Type e recebe 415 (ADR 0009)
  if (!type.includes("application/json")) throw new UnsupportedMediaTypeError();
  try {
    return await req.json();
  } catch {
    throw new ValidationError("JSON inválido");
  }
}

/** Recurso vira JSON; nada vira 204; um Response pronto (download de arquivo) passa como está. */
function respond(result: unknown, status: number) {
  if (result instanceof Response) return result;
  return result === undefined ? new Response(null, { status: 204 }) : Response.json(result, { status });
}

/** Rota que exige login (e, opcionalmente, um papel). Erros viram { error: { code, message } } com o status do AppError. */
export function route<P = Record<string, never>>(fn: (args: Args<P, SessionUser>) => Promise<unknown>, { role, status = 200 }: Options = {}) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      const user = await getCurrentUser();
      if (!user) throw new UnauthorizedError();
      if (role && user.role !== role) throw new ForbiddenError();
      const body = await readBody(req);
      return respond(await fn({ req, user, params: await ctx.params, body }), status);
    } catch (error) {
      return errorResponse(error, new URL(req.url).pathname);
    }
  };
}

/** Rota pública (ex.: cadastro). */
export function publicRoute<P = Record<string, never>>(fn: (args: Args<P, null>) => Promise<unknown>, { status = 200 }: Options = {}) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      const body = await readBody(req);
      return respond(await fn({ req, user: null, params: await ctx.params, body }), status);
    } catch (error) {
      return errorResponse(error, new URL(req.url).pathname);
    }
  };
}

const sameSecret = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Rota chamada só pelo agendador da Vercel, que manda `Authorization: Bearer <CRON_SECRET>` (ADR 0019). */
export function cronRoute(fn: () => Promise<unknown>) {
  return async (req: Request) => {
    try {
      const secret = process.env.CRON_SECRET;
      if (!secret || !sameSecret(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
        throw new UnauthorizedError("Acesso restrito ao agendador");
      }
      return respond(await fn(), 200);
    } catch (error) {
      return errorResponse(error, new URL(req.url).pathname);
    }
  };
}
