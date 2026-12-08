/**
 * Fase 1 (ADR 0018): minha conta (nome, senha, excluir) e gestão do grupo (remover, novo código, entrar).
 * Regras nos services e rotas da API com ataques.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const me = await import("@/app/api/me/route");
const password = await import("@/app/api/me/password/route");
const group = await import("@/app/api/me/group/route");
const invite = await import("@/app/api/leader/invite-code/route");
const disciple = await import("@/app/api/leader/disciples/[id]/route");
const dashboard = await import("@/app/api/leader/dashboard/route");
const prayers = await import("@/app/api/prayers/route");
const groupPrayers = await import("@/app/api/prayers/group/route");
const { saveTodayDevotional } = await import("@/lib/services/devotionals");
const { createPrayer } = await import("@/lib/services/prayers");
const { registerUser, verifyCredentials } = await import("@/lib/services/users");
const { Devotional } = await import("@/models/Devotional");
const { Prayer } = await import("@/models/Prayer");
const { User } = await import("@/models/User");

type H = (req: Request, ctx: { params: Promise<never> }) => Promise<Response>;
async function call(h: unknown, method: string, body?: unknown, params: object = {}) {
  const init: RequestInit = { method };
  if (body !== undefined) init.headers = { "content-type": "application/json" };
  if (body !== undefined) init.body = JSON.stringify(body);
  const res = await (h as H)(new Request("http://localhost/api/x", init), { params: Promise.resolve(params as never) });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}
const as = (u: { id: string; email: string }, role: SessionUser["role"]) => (session.user = { id: u.id, email: u.email, name: "x", role });

beforeEach(() => {
  session.user = null;
});

describe("minha conta", () => {
  it("GET devolve a conta: discípulo vê o líder; líder vê o código", async () => {
    const leader = await makeLeader("Pr. Marcos");
    const ana = await makeDisciple(leader.inviteCode, "Ana");
    as(ana, "disciple");
    expect((await call(me.GET, "GET")).json).toMatchObject({ name: "Ana", role: "disciple", leaderName: "Pr. Marcos", inviteCode: null });
    as(leader, "leader");
    expect((await call(me.GET, "GET")).json).toMatchObject({ role: "leader", inviteCode: leader.inviteCode, leaderName: null });
  });

  it("PATCH muda o nome; nome inválido é 422", async () => {
    const leader = await makeLeader();
    as(leader, "leader");
    expect((await call(me.PATCH, "PATCH", { name: "Pr. Marcos Silva" })).json.name).toBe("Pr. Marcos Silva");
    expect((await call(me.PATCH, "PATCH", { name: "X" })).status).toBe(422);
  });

  it("PATCH ignora campos que não são o nome (mass assignment de papel e e-mail)", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode, "Ana");
    as(ana, "disciple");
    await call(me.PATCH, "PATCH", { name: "Ana Clara", role: "leader", email: "hacker@x.com", inviteCode: "HACK" });
    const u = (await User.findById(ana.id).lean())!;
    expect(u).toMatchObject({ name: "Ana Clara", role: "disciple", email: ana.email });
    expect(u.inviteCode).toBeUndefined();
  });

  it("troca de senha exige a senha atual e segue as regras de senha forte", async () => {
    const leader = await makeLeader();
    as(leader, "leader");
    expect((await call(password.PUT, "PUT", { currentPassword: "errada123", newPassword: "NovaSenha1" })).json.error.message).toBe("Senha atual incorreta");
    expect((await call(password.PUT, "PUT", { currentPassword: "senha1234", newPassword: "fraca" })).status).toBe(422);
    expect((await call(password.PUT, "PUT", { currentPassword: "senha1234", newPassword: "NovaSenha1" })).status).toBe(204);
    expect(await verifyCredentials({ email: leader.email, password: "senha1234" })).toBeNull();
    expect(await verifyCredentials({ email: leader.email, password: "NovaSenha1" })).not.toBeNull();
  });

  it("excluir conta exige a senha e apaga tudo do discípulo", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode);
    await saveTodayDevotional(ana.id, validDevotional);
    await createPrayer(ana.id, { text: "Pedido da Ana", visibility: "group" });
    as(ana, "disciple");
    expect((await call(me.DELETE, "DELETE")).status).toBe(422); // sem senha
    expect((await call(me.DELETE, "DELETE", { password: "errada123" })).status).toBe(422);
    expect((await call(me.DELETE, "DELETE", { password: "senha1234" })).status).toBe(204);
    expect(await User.exists({ _id: ana.id })).toBeNull();
    expect(await Devotional.countDocuments({ user: ana.id })).toBe(0);
    expect(await Prayer.countDocuments({ user: ana.id })).toBe(0);
    // o cookie antigo não vale mais
    expect((await call(me.GET, "GET")).status).toBe(401);
  });

  it("líder que apaga a conta deixa os discípulos sem grupo, com os dados deles intactos", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    await saveTodayDevotional(ana.id, validDevotional);
    as(leader, "leader");
    await call(me.DELETE, "DELETE", { password: "senha1234" });
    const u = (await User.findById(ana.id).lean())!;
    expect(u.leader).toBeUndefined();
    expect(await Devotional.countDocuments({ user: ana.id })).toBe(1);
  });
});

describe("gestão do grupo", () => {
  it("novo código: o antigo para de funcionar e o novo funciona", async () => {
    const leader = await makeLeader();
    as(leader, "leader");
    const { json } = await call(invite.POST, "POST");
    expect(json.inviteCode).toMatch(/^[A-Z0-9]{8}$/);
    expect(json.inviteCode).not.toBe(leader.inviteCode);
    await expect(registerUser({ name: "Bia", email: "bia@x.com", password: "senha1234", role: "disciple", inviteCode: leader.inviteCode })).rejects.toThrow(
      "Código de convite inválido",
    );
    await registerUser({ name: "Bia", email: "bia@x.com", password: "senha1234", role: "disciple", inviteCode: json.inviteCode });
  });

  it("líder remove discípulo: some do painel e do mural, mas os dados continuam dele", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode, "Ana");
    const bruno = await makeDisciple(leader.inviteCode, "Bruno");
    await createPrayer(ana.id, { text: "Pedido da Ana", visibility: "group" });
    as(leader, "leader");
    expect((await call(disciple.DELETE, "DELETE", undefined, { id: ana.id })).status).toBe(204);
    expect((await call(dashboard.GET, "GET")).json.disciples.map((d: { name: string }) => d.name)).toEqual(["Bruno"]);
    expect((await call(disciple.GET, "GET", undefined, { id: ana.id })).status).toBe(404);
    as(bruno, "disciple");
    expect((await call(groupPrayers.GET, "GET")).json).toEqual([]);
    as(ana, "disciple");
    expect((await call(prayers.GET, "GET")).json).toHaveLength(1);
  });

  it("discípulo sem grupo entra em outro com código; código errado é 422", async () => {
    const liderA = await makeLeader("Líder A");
    const liderB = await makeLeader("Líder B");
    const ana = await makeDisciple(liderA.inviteCode);
    as(liderA, "leader");
    await call(disciple.DELETE, "DELETE", undefined, { id: ana.id });
    as(ana, "disciple");
    expect((await call(me.GET, "GET")).json.leaderName).toBeNull();
    expect((await call(group.PUT, "PUT", { inviteCode: "ERRADO12" })).status).toBe(422);
    expect((await call(group.PUT, "PUT", { inviteCode: liderB.inviteCode.toLowerCase() })).json.leaderName).toBe("Líder B");
  });
});

describe("segurança da fase 1", () => {
  it("401 sem login e 403 com papel errado", async () => {
    for (const [h, m] of [[me.PATCH, "PATCH"], [me.DELETE, "DELETE"], [password.PUT, "PUT"], [invite.POST, "POST"]] as const) {
      expect((await call(h, m, {})).status).toBe(401);
    }
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    expect((await call(invite.POST, "POST")).status).toBe(403);
    expect((await call(disciple.DELETE, "DELETE", undefined, { id: ana.id })).status).toBe(403);
    as(leader, "leader");
    expect((await call(group.PUT, "PUT", { inviteCode: leader.inviteCode })).status).toBe(403);
  });

  it("líder não remove discípulo de outro grupo (IDOR) nem um id inventado", async () => {
    const liderA = await makeLeader();
    const ana = await makeDisciple(liderA.inviteCode);
    const intruso = await makeLeader();
    as(intruso, "leader");
    expect((await call(disciple.DELETE, "DELETE", undefined, { id: ana.id })).status).toBe(404);
    expect((await call(disciple.DELETE, "DELETE", undefined, { id: { $ne: null } })).status).toBe(404);
    expect(String((await User.findById(ana.id).lean())!.leader)).toBe(liderA.id);
  });

  it("injeção NoSQL no código de convite e na senha é recusada", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    expect((await call(group.PUT, "PUT", { inviteCode: { $ne: null } })).status).toBe(422);
    expect((await call(me.DELETE, "DELETE", { password: { $ne: null } })).status).toBe(422);
    expect(await User.exists({ _id: ana.id })).not.toBeNull();
  });
});
