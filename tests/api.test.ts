/**
 * API REST (ADR 0005): status HTTP, formato das respostas e ataques nas rotas.
 * Chama os handlers exportados direto, com a sessão do NextAuth simulada.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const users = await import("@/app/api/users/route");
const me = await import("@/app/api/me/route");
const devotionals = await import("@/app/api/devotionals/route");
const today = await import("@/app/api/devotionals/today/route");
const reply = await import("@/app/api/devotionals/[id]/reply/route");
const amen = await import("@/app/api/devotionals/[id]/amen/route");
const prayers = await import("@/app/api/prayers/route");
const prayer = await import("@/app/api/prayers/[id]/route");
const group = await import("@/app/api/prayers/group/route");
const dashboard = await import("@/app/api/leader/dashboard/route");
const disciple = await import("@/app/api/leader/disciples/[id]/route");
const leaderPrayers = await import("@/app/api/leader/prayers/route");
const { errorResponse } = await import("@/lib/api/handler");

type Handler = (req: Request, ctx: { params: Promise<never> }) => Promise<Response>;

/** Faz a "requisição" a um handler e devolve status + corpo JSON. */
async function call(h: unknown, method: string, { body, params = {}, raw }: { body?: unknown; params?: object; raw?: { type: string; text: string } } = {}) {
  const headers = new Headers();
  let payload: string | undefined;
  if (raw) {
    headers.set("content-type", raw.type);
    payload = raw.text;
  } else if (body !== undefined) {
    headers.set("content-type", "application/json");
    payload = JSON.stringify(body);
  }
  const res = await (h as Handler)(new Request("http://localhost/api/x", { method, headers, body: payload }), { params: Promise.resolve(params as never) });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

const as = (u: { id: string; email: string }, role: SessionUser["role"]) => {
  session.user = { id: u.id, email: u.email, name: "Teste", role };
};

async function group2() {
  const leader = await makeLeader("Pr. Marcos");
  const ana = await makeDisciple(leader.inviteCode, "Ana");
  const bruno = await makeDisciple(leader.inviteCode, "Bruno");
  return { leader, ana, bruno };
}

beforeEach(() => {
  session.user = null;
});

describe("POST /api/users (cadastro)", () => {
  it("201 devolve o usuário sem a senha", async () => {
    const r = await call(users.POST, "POST", { body: { name: "Pr. Marcos", email: "marcos@x.com", password: "senha1234", role: "leader" } });
    expect(r.status).toBe(201);
    expect(r.json).toMatchObject({ name: "Pr. Marcos", email: "marcos@x.com", role: "leader" });
    expect(JSON.stringify(r.json)).not.toMatch(/password|senha1234/);
  });

  it("409 com e-mail repetido, 422 com dados inválidos", async () => {
    const body = { name: "Ana", email: "ana@x.com", password: "senha1234", role: "leader" };
    await call(users.POST, "POST", { body });
    expect((await call(users.POST, "POST", { body })).json.error.code).toBe("conflict");
    const bad = await call(users.POST, "POST", { body: { ...body, email: "x@x.com", password: "123" } });
    expect(bad.status).toBe(422);
    expect(bad.json.error).toEqual({ code: "validation_error", message: "A senha precisa de pelo menos 8 caracteres" });
  });

  it("415 para corpo que não é JSON (formulário de outro site / CSRF)", async () => {
    const r = await call(users.POST, "POST", { raw: { type: "application/x-www-form-urlencoded", text: "name=Eva&email=e@x.com" } });
    expect(r.status).toBe(415);
  });

  it("422 para JSON quebrado ou corpo que não é objeto", async () => {
    expect((await call(users.POST, "POST", { raw: { type: "application/json", text: "{nome:" } })).status).toBe(422);
    const arr = await call(users.POST, "POST", { body: [1, 2] });
    expect(arr.json.error.message).toBe("Envie um objeto JSON com os campos esperados");
  });
});

describe("autenticação e papéis", () => {
  it("401 sem login em todas as rotas privadas", async () => {
    for (const [h, m] of [[me.GET, "GET"], [devotionals.GET, "GET"], [prayers.GET, "GET"], [dashboard.GET, "GET"], [leaderPrayers.GET, "GET"]] as const) {
      const r = await call(h, m);
      expect(r).toEqual({ status: 401, json: { error: { code: "unauthorized", message: "Faça login para continuar" } } });
    }
  });

  it("GET /api/me devolve o usuário da sessão", async () => {
    const { ana } = await group2();
    as(ana, "disciple");
    expect((await call(me.GET, "GET")).json).toMatchObject({ id: ana.id, role: "disciple" });
  });

  it("403 quando o papel não é o da rota", async () => {
    const { leader, ana } = await group2();
    as(leader, "leader");
    expect((await call(today.PUT, "PUT", { body: validDevotional })).status).toBe(403);
    expect((await call(prayers.POST, "POST", { body: { text: "Pedido do líder" } })).status).toBe(403);
    as(ana, "disciple");
    expect((await call(dashboard.GET, "GET")).status).toBe(403);
    expect((await call(reply.PUT, "PUT", { body: { reply: "oi" }, params: { id: "x" } })).status).toBe(403);
  });
});

describe("devocionais", () => {
  it("PUT /today salva e GET devolve a visão do dia", async () => {
    const { ana } = await group2();
    as(ana, "disciple");
    const put = await call(today.PUT, "PUT", { body: { ...validDevotional, private: true } });
    expect(put.status).toBe(200);
    expect(put.json).toMatchObject({ reflection: validDevotional.reflection, private: true });
    const get = await call(devotionals.GET, "GET");
    expect(get.json.streak).toMatchObject({ current: 1, doneToday: true });
  });

  it("líder responde e define amém; outro líder recebe 404", async () => {
    const { leader, ana } = await group2();
    as(ana, "disciple");
    const { json: dev } = await call(today.PUT, "PUT", { body: validDevotional });

    as(leader, "leader");
    expect((await call(reply.PUT, "PUT", { body: { reply: "Amém, Ana!" }, params: { id: dev.id } })).json.reply).toBe("Amém, Ana!");
    expect((await call(amen.PUT, "PUT", { body: { amen: true }, params: { id: dev.id } })).json.amen).toBe(true);
    expect((await call(amen.PUT, "PUT", { body: { amen: "sim" }, params: { id: dev.id } })).status).toBe(422);

    const intruso = await makeLeader();
    as(intruso, "leader");
    expect((await call(reply.PUT, "PUT", { body: { reply: "x" }, params: { id: dev.id } })).status).toBe(404);
    expect((await call(amen.PUT, "PUT", { body: { amen: true }, params: { id: "../../etc" } })).status).toBe(404);
  });

  it("reflexão privada não vaza pela rota do líder", async () => {
    const { leader, ana } = await group2();
    as(ana, "disciple");
    await call(today.PUT, "PUT", { body: { ...validDevotional, private: true } });
    as(leader, "leader");
    const r = await call(disciple.GET, "GET", { params: { id: ana.id } });
    expect(r.status).toBe(200);
    expect(JSON.stringify(r.json)).not.toContain(validDevotional.reflection);
  });
});

describe("pedidos de oração", () => {
  it("POST 201, PATCH 200, DELETE 204", async () => {
    const { ana } = await group2();
    as(ana, "disciple");
    const created = await call(prayers.POST, "POST", { body: { text: "Pela minha família", visibility: "group" } });
    expect(created.status).toBe(201);
    expect(created.json).toMatchObject({ text: "Pela minha família", visibility: "group", answered: false });
    const patched = await call(prayer.PATCH, "PATCH", { body: { answered: true }, params: { id: created.json.id } });
    expect(patched.json.answered).toBe(true);
    expect((await call(prayer.DELETE, "DELETE", { params: { id: created.json.id } })).status).toBe(204);
    expect((await call(prayers.GET, "GET")).json).toEqual([]);
  });

  it("pedido de outra pessoa responde 404 (IDOR) e não muda", async () => {
    const { ana, bruno } = await group2();
    as(ana, "disciple");
    const { json: p } = await call(prayers.POST, "POST", { body: { text: "Pedido da Ana" } });
    as(bruno, "disciple");
    expect((await call(prayer.PATCH, "PATCH", { body: { answered: true }, params: { id: p.id } })).status).toBe(404);
    expect((await call(prayer.DELETE, "DELETE", { params: { id: p.id } })).status).toBe(404);
    as(ana, "disciple");
    expect((await call(prayers.GET, "GET")).json[0]).toMatchObject({ id: p.id, answered: false });
  });

  it("mass assignment: campo 'user' no corpo é ignorado", async () => {
    const { ana, bruno } = await group2();
    as(bruno, "disciple");
    await call(prayers.POST, "POST", { body: { text: "Tentando criar em nome da Ana", user: ana.id, answered: true } });
    as(ana, "disciple");
    expect((await call(prayers.GET, "GET")).json).toEqual([]);
    as(bruno, "disciple");
    expect((await call(prayers.GET, "GET")).json[0].answered).toBe(false);
  });

  it("mural: só pedidos do grupo; o líder vê todos", async () => {
    const { leader, ana, bruno } = await group2();
    as(ana, "disciple");
    await call(prayers.POST, "POST", { body: { text: "Para o grupo", visibility: "group" } });
    await call(prayers.POST, "POST", { body: { text: "Só para o líder" } });
    as(bruno, "disciple");
    expect((await call(group.GET, "GET")).json.map((p: { text: string }) => p.text)).toEqual(["Para o grupo"]);
    as(leader, "leader");
    expect((await call(leaderPrayers.GET, "GET")).json).toHaveLength(2);
  });
});

describe("painel do líder", () => {
  it("dashboard e detalhe; discípulo de outro grupo é 404", async () => {
    const { leader, ana } = await group2();
    as(leader, "leader");
    const d = await call(dashboard.GET, "GET");
    expect(d.json.disciples.map((x: { name: string }) => x.name)).toEqual(["Ana", "Bruno"]);
    expect((await call(disciple.GET, "GET", { params: { id: ana.id } })).json.name).toBe("Ana");
    const outro = await makeLeader();
    as(outro, "leader");
    expect((await call(disciple.GET, "GET", { params: { id: ana.id } })).json.error.code).toBe("not_found");
  });
});

describe("erros internos", () => {
  it("500 genérico, sem vazar a mensagem do erro", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await errorResponse(new Error("MongoServerError: senha do banco xyz"));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("xyz");
  });
});

describe("mensagens de validação", () => {
  it("campo ausente responde em português", async () => {
    const r = await call(users.POST, "POST", { body: {} });
    expect(r.status).toBe(422);
    expect(r.json.error.message).toBe("Informe o nome");
    const typo = await call(users.POST, "POST", { body: { name: "Ana", email: "a@x.com", password: "senha1234", role: "leader", inviteCode: 123 } });
    expect(typo.json.error.message).not.toMatch(/Invalid|expected/);
  });
});
