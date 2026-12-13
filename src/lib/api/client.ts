/** Erro de uma chamada à API, com a mensagem que o servidor mandou ({ error: { code, message } }). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/** Cliente da API do Doulos (ADR 0006). O cookie de sessão vai junto porque é a mesma origem. */
export async function api<T = unknown>(method: Method, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      keepalive: method === "DELETE", // um "apagar" com Desfazer pode ser confirmado quando a página já está fechando (ADR 0038)
    });
  } catch {
    throw new ApiError("Sem conexão com o servidor. Verifique a internet e tente de novo.", 0, "network_error");
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(data?.error?.message ?? "Não foi possível concluir. Tente de novo.", res.status, data?.error?.code ?? "unknown");
  }
  return data as T;
}
