/**
 * Fase 3 (ADR 0020 e 0021): calendário do ano, leitura do grupo e anotações privadas do líder.
 * Regras nos services e rotas da API com ataques (401, 403, 404 de outro grupo, 422).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const reading = await import("@/app/api/reading/route");
const leaderReading = await import("@/app/api/leader/reading/route");
const notes = await import("@/app/api/leader/disciples/[id]/notes/route");
const note = await import("@/app/api/leader/disciples/[id]/notes/[noteId]/route");
const disciple = await import("@/app/api/leader/disciples/[id]/route");
const me = await import("@/app/api/me/route");
const group = await import("@/app/api/me/group/route");
const { saveTodayDevotional, getOverview } = await import("@/lib/services/devotionals");
const { Note } = await import("@/models/Note");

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

describe("calendário do ano", () => {
  it("a visão geral traz 53 semanas com o dia de hoje marcado", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    await saveTodayDevotional(ana.id, validDevotional);
    const { year } = await getOverview(ana.id);
    expect(year.length).toBeGreaterThanOrEqual(52 * 7 + 1);
    expect(year.at(-1)!.done).toBe(true);
    expect(year.filter((d) => d.done)).toHaveLength(1);
  });
});

describe("leitura do grupo", () => {
  it("o líder define e o grupo inteiro vê a mesma passagem", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    const put = await call(leaderReading.PUT, "PUT", { passage: "  Evangelho de João  ", note: "Um capítulo por dia" });
    expect(put.status).toBe(200);
    expect(put.json).toMatchObject({ passage: "Evangelho de João", note: "Um capítulo por dia" });
    expect(put.json.since).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect((await call(reading.GET, "GET")).json.passage).toBe("Evangelho de João");
    as(ana, "disciple");
    expect((await call(reading.GET, "GET")).json).toMatchObject({ passage: "Evangelho de João", note: "Um capítulo por dia" });
  });

  it("outro grupo não vê a leitura; discípulo sem grupo recebe null", async () => {
    const leader = await makeLeader();
    const other = await makeLeader();
    const bia = await makeDisciple(other.inviteCode);
    as(leader, "leader");
    await call(leaderReading.PUT, "PUT", { passage: "Salmos" });
    as(bia, "disciple");
    expect((await call(reading.GET, "GET")).json).toBeNull();
  });

  it("DELETE tira a leitura (204) e o grupo passa a receber null", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    await call(leaderReading.PUT, "PUT", { passage: "Romanos" });
    expect((await call(leaderReading.DELETE, "DELETE")).status).toBe(204);
    as(ana, "disciple");
    expect((await call(reading.GET, "GET")).json).toBeNull();
  });

  describe("ataques", () => {
    it("sem login é 401", async () => {
      expect((await call(reading.GET, "GET")).status).toBe(401);
      expect((await call(leaderReading.PUT, "PUT", { passage: "João" })).status).toBe(401);
      expect((await call(leaderReading.DELETE, "DELETE")).status).toBe(401);
    });

    it("discípulo não define a leitura do grupo (403)", async () => {
      const leader = await makeLeader();
      const ana = await makeDisciple(leader.inviteCode);
      as(ana, "disciple");
      expect((await call(leaderReading.PUT, "PUT", { passage: "Apocalipse" })).status).toBe(403);
      expect((await call(leaderReading.DELETE, "DELETE")).status).toBe(403);
    });

    it("entrada inválida e injeção NoSQL são 422", async () => {
      const leader = await makeLeader();
      as(leader, "leader");
      expect((await call(leaderReading.PUT, "PUT", { passage: "" })).status).toBe(422);
      expect((await call(leaderReading.PUT, "PUT", { passage: "x".repeat(121) })).status).toBe(422);
      expect((await call(leaderReading.PUT, "PUT", { passage: { $ne: null } })).status).toBe(422);
      expect((await call(leaderReading.PUT, "PUT", { passage: "João", note: "x".repeat(301) })).status).toBe(422);
    });
  });
});

describe("anotações do líder", () => {
  it("o líder anota, vê no detalhe do discípulo (mais recente primeiro) e apaga", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    const first = await call(notes.POST, "POST", { text: "Conversamos sobre o trabalho novo." }, { id: ana.id });
    expect(first.status).toBe(201);
    expect(first.json).toMatchObject({ text: "Conversamos sobre o trabalho novo." });
    await new Promise((r) => setTimeout(r, 5));
    await call(notes.POST, "POST", { text: "Orar pela mãe dela." }, { id: ana.id });

    const detail = await call(disciple.GET, "GET", undefined, { id: ana.id });
    expect(detail.json.notes.map((n: { text: string }) => n.text)).toEqual(["Orar pela mãe dela.", "Conversamos sobre o trabalho novo."]);

    expect((await call(note.DELETE, "DELETE", undefined, { id: ana.id, noteId: first.json.id })).status).toBe(204);
    expect((await call(disciple.GET, "GET", undefined, { id: ana.id })).json.notes).toHaveLength(1);
  });

  it("o discípulo nunca recebe as anotações", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    await call(notes.POST, "POST", { text: "Anotação confidencial do líder" }, { id: ana.id });
    as(ana, "disciple");
    expect(JSON.stringify((await call(me.GET, "GET")).json)).not.toContain("confidencial");
    expect((await call(notes.POST, "POST", { text: "x" }, { id: ana.id })).status).toBe(403);
  });

  it("removido do grupo ou trocando de grupo, as anotações do líder anterior somem", async () => {
    const leader = await makeLeader();
    const other = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const bia = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    await call(notes.POST, "POST", { text: "Sobre a Ana" }, { id: ana.id });
    await call(notes.POST, "POST", { text: "Sobre a Bia" }, { id: bia.id });

    await call(disciple.DELETE, "DELETE", undefined, { id: ana.id });
    expect(await Note.countDocuments({ disciple: ana.id })).toBe(0);

    as(bia, "disciple");
    await call(group.PUT, "PUT", { inviteCode: other.inviteCode });
    expect(await Note.countDocuments({ disciple: bia.id })).toBe(0);
  });

  it("apagar a conta do líder apaga as anotações dele", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    await call(notes.POST, "POST", { text: "Anotação" }, { id: ana.id });
    expect((await call(me.DELETE, "DELETE", { password: "senha1234" })).status).toBe(204);
    expect(await Note.countDocuments({ leader: leader.id })).toBe(0);
  });

  describe("ataques", () => {
    it("sem login é 401", async () => {
      expect((await call(notes.POST, "POST", { text: "x" }, { id: "x" })).status).toBe(401);
      expect((await call(note.DELETE, "DELETE", undefined, { id: "x", noteId: "y" })).status).toBe(401);
    });

    it("discípulo de outro grupo, id inválido ou de líder: 404 (IDOR)", async () => {
      const leader = await makeLeader();
      const other = await makeLeader();
      const bia = await makeDisciple(other.inviteCode);
      as(leader, "leader");
      expect((await call(notes.POST, "POST", { text: "Intrusa" }, { id: bia.id })).status).toBe(404);
      expect((await call(notes.POST, "POST", { text: "Intrusa" }, { id: "nao-e-id" })).status).toBe(404);
      expect((await call(notes.POST, "POST", { text: "Intrusa" }, { id: other.id })).status).toBe(404);
      expect(await Note.countDocuments({ disciple: bia.id })).toBe(0);
    });

    it("outro líder não apaga a anotação (404) e ela continua lá", async () => {
      const leader = await makeLeader();
      const other = await makeLeader();
      const ana = await makeDisciple(leader.inviteCode);
      as(leader, "leader");
      const { json } = await call(notes.POST, "POST", { text: "Minha anotação" }, { id: ana.id });
      as(other, "leader");
      expect((await call(note.DELETE, "DELETE", undefined, { id: ana.id, noteId: json.id })).status).toBe(404);
      expect((await call(note.DELETE, "DELETE", undefined, { id: ana.id, noteId: "nao-e-id" })).status).toBe(404);
      expect(await Note.countDocuments({ _id: json.id })).toBe(1);
    });

    it("texto vazio, longo demais ou objeto é 422", async () => {
      const leader = await makeLeader();
      const ana = await makeDisciple(leader.inviteCode);
      as(leader, "leader");
      expect((await call(notes.POST, "POST", { text: "   " }, { id: ana.id })).status).toBe(422);
      expect((await call(notes.POST, "POST", { text: "x".repeat(2001) }, { id: ana.id })).status).toBe(422);
      expect((await call(notes.POST, "POST", { text: { $gt: "" } }, { id: ana.id })).status).toBe(422);
    });
  });
});
