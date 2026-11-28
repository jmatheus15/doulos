import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "@/lib/api/client";

const reply = (status: number, body?: unknown) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body === undefined ? null : JSON.stringify(body), { status }));

afterEach(() => vi.restoreAllMocks());

describe("cliente da API do frontend", () => {
  it("envia JSON e devolve o corpo", async () => {
    const spy = reply(201, { id: "1", text: "Pedido" });
    expect(await api("POST", "/api/prayers", { text: "Pedido" })).toEqual({ id: "1", text: "Pedido" });
    const [, init] = spy.mock.calls[0];
    expect(init).toMatchObject({ method: "POST", headers: { "content-type": "application/json" }, body: '{"text":"Pedido"}' });
  });

  it("204 devolve undefined", async () => {
    reply(204);
    expect(await api("DELETE", "/api/prayers/1")).toBeUndefined();
  });

  it("erro da API vira ApiError com a mensagem do servidor", async () => {
    reply(422, { error: { code: "validation_error", message: "Pedido muito curto" } });
    const err = await api("POST", "/api/prayers", {}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toBeInstanceOf(Error);
    expect(err).toMatchObject({ status: 422, code: "validation_error", message: "Pedido muito curto" });
  });

  it("resposta sem JSON e falta de rede têm mensagens em português", async () => {
    reply(502);
    await expect(api("GET", "/api/me")).rejects.toThrow("Não foi possível concluir. Tente de novo.");
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(api("GET", "/api/me")).rejects.toMatchObject({ status: 0, code: "network_error" });
  });
});
