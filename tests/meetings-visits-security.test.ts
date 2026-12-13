/** Segurança das rotas de encontros fixos (ADR 0049), visitantes e visitas (ADR 0050): 401, 403, 404 de outro líder e 422. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

vi.mock("web-push", () => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const schedule = await import("@/app/api/leader/schedule/route");
const scheduleItem = await import("@/app/api/leader/schedule/[id]/route");
const skips = await import("@/app/api/leader/schedule/[id]/skips/route");
const visitors = await import("@/app/api/leader/visitors/route");
const visitor = await import("@/app/api/leader/visitors/[id]/route");
const visitorVisits = await import("@/app/api/leader/visitors/[id]/visits/route");
const visits = await import("@/app/api/leader/visits/route");
const visit = await import("@/app/api/leader/visits/[id]/route");
const { addDays, dayKey } = await import("@/lib/dates");
const { addScheduleItem, weekdayOf } = await import("@/lib/services/meeting");
const { addVisitor } = await import("@/lib/services/visitors");
const { addVisit } = await import("@/lib/services/visits");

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

const today = dayKey();
const tomorrow = addDays(today, 1);
const cell = { weekday: weekdayOf(tomorrow), time: "19:30", place: "Casa do Pr. Marcos" };

async function setup() {
  const leader = await makeLeader();
  const other = await makeLeader();
  const ana = await makeDisciple(leader.inviteCode, "Ana Clara");
  const item = await addScheduleItem(leader.id, cell);
  const guest = await addVisitor(leader.id, { name: "Carla", date: today });
  const v = await addVisit(leader.id, { disciple: ana.id, date: tomorrow });
  // [rota, método, corpo válido, params]
  const routes: [unknown, string, unknown?, object?][] = [
    [schedule.GET, "GET"],
    [schedule.POST, "POST", { ...cell, weekday: (cell.weekday + 1) % 7 }],
    [scheduleItem.PUT, "PUT", cell, { id: item.id }],
    [skips.PUT, "PUT", { date: tomorrow, skipped: true }, { id: item.id }],
    [scheduleItem.DELETE, "DELETE", undefined, { id: item.id }],
    [visitors.GET, "GET"],
    [visitors.POST, "POST", { name: "Bia", date: today }],
    [visitor.PATCH, "PATCH", { contacted: true }, { id: guest.id }],
    [visitorVisits.PUT, "PUT", { date: today, came: true }, { id: guest.id }],
    [visitor.DELETE, "DELETE", undefined, { id: guest.id }],
    [visits.GET, "GET"],
    [visits.POST, "POST", { disciple: ana.id, date: tomorrow }],
    [visit.PATCH, "PATCH", { note: "Levar a Bíblia" }, { id: v.id }],
    [visit.DELETE, "DELETE", undefined, { id: v.id }],
  ];
  return { leader, other, ana, item, guest, v, routes };
}

describe("rotas de encontros fixos, visitantes e visitas", () => {
  it("sem login: 401 em todas", async () => {
    const { routes } = await setup();
    for (const [h, method, body, params] of routes) expect((await call(h, method, body, params)).status, method).toBe(401);
  });

  it("discípulo: 403 em todas", async () => {
    const { ana, routes } = await setup();
    as(ana, "disciple");
    for (const [h, method, body, params] of routes) expect((await call(h, method, body, params)).status, method).toBe(403);
  });

  it("outro líder: 404 no que é do primeiro e listas vazias", async () => {
    const { other, ana, item, guest, v } = await setup();
    as(other, "leader");
    for (const [h, method, body, params] of [
      [scheduleItem.PUT, "PUT", cell, { id: item.id }],
      [skips.PUT, "PUT", { date: tomorrow, skipped: true }, { id: item.id }],
      [scheduleItem.DELETE, "DELETE", undefined, { id: item.id }],
      [visitor.PATCH, "PATCH", { contacted: true }, { id: guest.id }],
      [visitorVisits.PUT, "PUT", { date: today, came: true }, { id: guest.id }],
      [visitor.DELETE, "DELETE", undefined, { id: guest.id }],
      [visits.POST, "POST", { disciple: ana.id, date: tomorrow }],
      [visit.PATCH, "PATCH", { note: "x" }, { id: v.id }],
      [visit.DELETE, "DELETE", undefined, { id: v.id }],
    ] as [unknown, string, unknown?, object?][]) {
      expect((await call(h, method, body, params)).status, method).toBe(404);
    }
    expect((await call(schedule.GET, "GET")).json).toMatchObject({ schedule: [], upcoming: [], extra: null });
    expect((await call(visitors.GET, "GET")).json).toEqual([]);
    expect((await call(visits.GET, "GET")).json).toEqual({ upcoming: [], recent: [], disciples: [] });
  });

  it("dono: funciona; entrada inválida e injeção NoSQL: 422; id malformado: 404", async () => {
    const { leader, ana, item, guest, v } = await setup();
    as(leader, "leader");
    expect((await call(schedule.POST, "POST", { ...cell, weekday: (cell.weekday + 1) % 7 })).status).toBe(201);
    expect((await call(schedule.POST, "POST", cell)).status).toBe(409); // mesmo dia da semana
    expect((await call(visitors.POST, "POST", { name: "Bia", date: today })).status).toBe(201);
    expect((await call(visits.POST, "POST", { disciple: ana.id, date: today })).status).toBe(201);
    expect((await call(skips.PUT, "PUT", { date: tomorrow, skipped: true }, { id: item.id })).json).toEqual({ date: tomorrow, skipped: true });

    for (const [h, method, body, params] of [
      [schedule.POST, "POST", { ...cell, time: "7h" }],
      [schedule.POST, "POST", { ...cell, place: { $gt: "" } }],
      [scheduleItem.PUT, "PUT", { ...cell, weekday: -1 }, { id: item.id }],
      [skips.PUT, "PUT", { date: tomorrow, skipped: "sim" }, { id: item.id }],
      [visitors.POST, "POST", { name: "Bia" }],
      [visitors.POST, "POST", { name: "Bia", date: today, note: "x".repeat(501) }],
      [visitor.PATCH, "PATCH", { contacted: false }, { id: guest.id }],
      [visitorVisits.PUT, "PUT", { date: { $ne: null }, came: true }, { id: guest.id }],
      [visits.POST, "POST", { disciple: [ana.id], date: today }],
      [visit.PATCH, "PATCH", {}, { id: v.id }],
    ] as [unknown, string, unknown?, object?][]) {
      expect((await call(h, method, body, params)).status, `${method} ${JSON.stringify(body)}`).toBe(422);
    }
    expect((await call(scheduleItem.DELETE, "DELETE", undefined, { id: "nao-e-um-id" })).status).toBe(404);
    expect((await call(visitor.DELETE, "DELETE", undefined, { id: "nao-e-um-id" })).status).toBe(404);
    expect((await call(visit.DELETE, "DELETE", undefined, { id: "nao-e-um-id" })).status).toBe(404);
    expect((await call(scheduleItem.DELETE, "DELETE", undefined, { id: item.id })).status).toBe(204);
  });
});
