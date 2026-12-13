/** Segurança das rotas do acompanhamento (ADR 0041 a 0047): sem login 401, papel errado 403, outro grupo 404, entrada inválida 422. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

vi.mock("web-push", () => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const today = await import("@/app/api/leader/today/route");
const seen = await import("@/app/api/leader/inbox/seen/route");
const highlight = await import("@/app/api/devotionals/[id]/highlight/route");
const talk = await import("@/app/api/me/talk-request/route");
const resolve = await import("@/app/api/leader/disciples/[id]/talk-request/route");
const journey = await import("@/app/api/leader/disciples/[id]/journey/route");
const note = await import("@/app/api/leader/disciples/[id]/notes/[noteId]/route");
const agenda = await import("@/app/api/leader/agenda/route");
const trend = await import("@/app/api/leader/trend/route");
const me = await import("@/app/api/me/route");
const { saveTodayDevotional } = await import("@/lib/services/devotionals");
const { addNote } = await import("@/lib/services/notes");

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

async function setup() {
  const leader = await makeLeader();
  const other = await makeLeader();
  const ana = await makeDisciple(leader.inviteCode, "Ana Clara");
  const dev = await saveTodayDevotional(ana.id, validDevotional);
  const n = await addNote(leader.id, ana.id, { text: "Ligar no sábado" });
  return { leader, other, ana, dev, n };
}

describe("rotas do acompanhamento", () => {
  it("sem login: 401 em todas", async () => {
    const { ana, dev, n } = await setup();
    const routes: [unknown, string, unknown?, object?][] = [
      [today.GET, "GET"],
      [seen.PUT, "PUT", { all: true }],
      [highlight.PUT, "PUT", { highlight: true }, { id: dev.id }],
      [talk.PUT, "PUT", {}],
      [talk.DELETE, "DELETE"],
      [resolve.DELETE, "DELETE", undefined, { id: ana.id }],
      [journey.PUT, "PUT", { step: "baptism", date: "2026-01-01" }, { id: ana.id }],
      [note.PATCH, "PATCH", { done: true }, { id: ana.id, noteId: n.id }],
      [agenda.GET, "GET"],
      [trend.GET, "GET"],
    ];
    for (const [h, method, body, params] of routes) expect((await call(h, method, body, params)).status, method).toBe(401);
  });

  it("papel errado: discípulo nas rotas do líder e líder no 'Quero conversar' recebem 403", async () => {
    const { leader, ana, dev, n } = await setup();
    as(ana, "disciple");
    for (const [h, method, body, params] of [
      [today.GET, "GET"],
      [seen.PUT, "PUT", { all: true }],
      [highlight.PUT, "PUT", { highlight: true }, { id: dev.id }],
      [resolve.DELETE, "DELETE", undefined, { id: ana.id }],
      [journey.PUT, "PUT", { step: "baptism", date: "2026-01-01" }, { id: ana.id }],
      [note.PATCH, "PATCH", { done: true }, { id: ana.id, noteId: n.id }],
      [agenda.GET, "GET"],
      [trend.GET, "GET"],
    ] as [unknown, string, unknown?, object?][]) {
      expect((await call(h, method, body, params)).status, method).toBe(403);
    }
    as(leader, "leader");
    expect((await call(talk.PUT, "PUT", {})).status).toBe(403);
  });

  it("recurso de outro grupo: 404 sem revelar que existe", async () => {
    const { other, ana, dev, n } = await setup();
    as(other, "leader");
    expect((await call(seen.PUT, "PUT", { kind: "devotional", id: dev.id })).status).toBe(404);
    expect((await call(highlight.PUT, "PUT", { highlight: true }, { id: dev.id })).status).toBe(404);
    expect((await call(resolve.DELETE, "DELETE", undefined, { id: ana.id })).status).toBe(404);
    expect((await call(journey.PUT, "PUT", { step: "baptism", date: "2026-01-01" }, { id: ana.id })).status).toBe(404);
    expect((await call(note.PATCH, "PATCH", { done: true }, { id: ana.id, noteId: n.id })).status).toBe(404);
    // id inválido também é 404, não 500
    expect((await call(resolve.DELETE, "DELETE", undefined, { id: "abc" })).status).toBe(404);
    expect((await call(journey.PUT, "PUT", { step: "baptism", date: "2026-01-01" }, { id: { $ne: null } })).status).toBe(404);
    // os painéis do outro líder não trazem nada do grupo
    const t = await call(today.GET, "GET");
    expect(t.json).toEqual({ alerts: [], inbox: [], followUps: [], birthdays: [], visits: [], visitors: [] });
  });

  it("entrada inválida: 422 com mensagem em português (inclusive injeção NoSQL)", async () => {
    const { leader, ana, dev, n } = await setup();
    as(leader, "leader");
    for (const [h, body, params] of [
      [seen.PUT, { kind: "devotional", id: { $ne: null } }],
      [seen.PUT, []],
      [highlight.PUT, { highlight: "sim" }, { id: dev.id }],
      [journey.PUT, { step: { $gt: "" }, date: "2026-01-01" }, { id: ana.id }],
      [journey.PUT, { step: "baptism", date: "2099-01-01" }, { id: ana.id }],
      [note.PATCH, { done: 1 }, { id: ana.id, noteId: n.id }],
    ] as [unknown, unknown, object?][]) {
      const r = await call(h, "PUT", body, params);
      expect(r.status, JSON.stringify(body)).toBe(422);
      expect(r.json.error.code).toBe("validation_error");
    }
    as(ana, "disciple");
    expect((await call(talk.PUT, "PUT", { note: { $where: "1" } })).status).toBe(422);
    expect((await call(me.PATCH, "PATCH", { birthDate: "3000-01-01" })).status).toBe(422);
  });

  it("caminho feliz pela API: o discípulo pede conversa e o líder vê no painel", async () => {
    const { leader, ana } = await setup();
    as(ana, "disciple");
    expect((await call(talk.PUT, "PUT", { note: "Preciso de conselho" })).status).toBe(200);
    as(leader, "leader");
    const t = await call(today.GET, "GET");
    expect(t.json.alerts[0]).toMatchObject({ id: ana.id, reasons: [{ kind: "talk", note: "Preciso de conselho" }] });
    expect(t.json.inbox).toHaveLength(1);
    expect((await call(resolve.DELETE, "DELETE", undefined, { id: ana.id })).status).toBe(204);
    expect((await call(trend.GET, "GET")).json.weeks).toHaveLength(12);
    expect((await call(agenda.GET, "GET")).status).toBe(200);
  });
});
