import type { Instrumentation } from "next";

/** Erros que escapam de páginas e rotas no servidor vão para o monitoramento (ADR 0035). */
export const onRequestError: Instrumentation.onRequestError = async (error, request) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return; // o banco (Mongoose) só roda no Node
  const { reportError } = await import("@/lib/services/monitoring");
  await reportError(error, { source: "server", where: request.path });
};
