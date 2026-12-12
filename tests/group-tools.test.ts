/** Presença nos encontros e plano de leitura por capítulos (ADR 0029). */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const attendance = await import("@/app/api/leader/attendance/route");
const leaderReading = await import("@/app/api/leader/reading/route");
const reading = await import("@/app/api/reading/route");
const disciple = await import("@/app/api/leader/disciples/[id]/route");
const group = await import("@/app/api/me/group/route");
const me = await import("@/app/api/me/route");
const { BOOKS, BOOK_NAMES } = await import("@/lib/bible");
const { addDays, dayKey } = await import("@/lib/dates");
const { getGroupReading } = await import("@/lib/services/reading");
const { Attendance } = await import("@/models/Attendance");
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
const meetOn = (leaderId: string, date: string) => User.updateOne({ _id: leaderId }, { $set: { meeting: { date, time: "19:30", place: "Casa" } } });

beforeEach(() => {
  session.user = null;
});

describe("presença nos encontros", () => {
  it("no dia do encontro o líder marca quem foi; a página do discípulo mostra o histórico", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const bruno = await makeDisciple(leader.inviteCode);
    await meetOn(leader.id, dayKey());
    as(leader, "leader");
    expect((await call(attendance.GET, "GET")).json).toMatchObject({ date: dayKey(), present: [] });

    const put = await call(attendance.PUT, "PUT", { date: dayKey(), present: [ana.id, ana.id] });
    expect(put).toMatchObject({ status: 200, json: { date: dayKey(), present: [ana.id] } }); // repetido conta uma vez
    expect((await call(attendance.GET, "GET")).json.present).toEqual([ana.id]);

    expect((await call(disciple.GET, "GET", undefined, { id: ana.id })).json.attendance).toEqual([{ date: dayKey(), present: true }]);
    expect((await call(disciple.GET, "GET", undefined, { id: bruno.id })).json.attendance).toEqual([{ date: dayKey(), present: false }]);
  });

  it("encontro futuro ainda não tem lista de presença", async () => {
    const leader = await makeLeader();
    await meetOn(leader.id, addDays(dayKey(), 2));
    as(leader, "leader");
    expect((await call(attendance.GET, "GET")).json).toBeNull();
  });

  it("sair do grupo ou apagar a conta tira a pessoa das listas; o líder apagar a conta apaga as listas", async () => {
    const leader = await makeLeader();
    const other = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const bruno = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    await call(attendance.PUT, "PUT", { date: dayKey(), present: [ana.id, bruno.id] });

    as(ana, "disciple");
    await call(group.PUT, "PUT", { inviteCode: other.inviteCode });
    as(bruno, "disciple");
    await call(me.DELETE, "DELETE", { password: "senha1234" });
    expect((await Attendance.findOne({ leader: leader.id }).lean())!.present).toHaveLength(0);

    as(leader, "leader");
    await call(me.DELETE, "DELETE", { password: "senha1234" });
    expect(await Attendance.countDocuments({ leader: leader.id })).toBe(0);
  });

  describe("ataques", () => {
    it("sem login 401; discípulo 403", async () => {
      expect((await call(attendance.PUT, "PUT", { date: dayKey(), present: [] })).status).toBe(401);
      const leader = await makeLeader();
      const ana = await makeDisciple(leader.inviteCode);
      as(ana, "disciple");
      expect((await call(attendance.PUT, "PUT", { date: dayKey(), present: [ana.id] })).status).toBe(403);
      expect((await call(attendance.GET, "GET")).status).toBe(403);
    });

    it("discípulo de outro grupo na lista é 422 e nada é gravado (IDOR)", async () => {
      const leader = await makeLeader();
      const other = await makeLeader();
      const ana = await makeDisciple(leader.inviteCode);
      const intrusa = await makeDisciple(other.inviteCode);
      as(leader, "leader");
      const r = await call(attendance.PUT, "PUT", { date: dayKey(), present: [ana.id, intrusa.id] });
      expect(r).toMatchObject({ status: 422, json: { error: { message: "Lista de presença inválida" } } });
      expect(await Attendance.countDocuments({})).toBe(0);
    });

    it.each([
      [{ date: addDays(dayKey(), 1), present: [] }, "A presença é marcada no dia do encontro ou depois"],
      [{ date: "2026-02-30", present: [] }, "Data inválida"],
      [{ date: dayKey(), present: [{ $ne: null }] }, "Lista de presença inválida"],
      [{ date: dayKey(), present: "todos" }, "Lista de presença inválida"],
    ])("entrada inválida %o → 422", async (body, message) => {
      const leader = await makeLeader();
      as(leader, "leader");
      const r = await call(attendance.PUT, "PUT", body);
      expect(r).toMatchObject({ status: 422, json: { error: { message } } });
    });
  });
});

describe("plano de leitura por capítulos", () => {
  it("a tabela tem 66 livros e 1.189 capítulos", () => {
    expect(BOOK_NAMES).toHaveLength(66);
    expect(Object.values(BOOKS).reduce((a, b) => a + b, 0)).toBe(1189);
  });

  it("o líder escolhe um livro e o grupo lê um capítulo por dia, começando hoje", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    const put = await call(leaderReading.PUT, "PUT", { book: "João", note: "Um capítulo por dia" });
    expect(put.json).toMatchObject({ passage: "João 1", plan: { book: "João", day: 1, total: 21 }, since: dayKey() });
    as(ana, "disciple");
    expect((await call(reading.GET, "GET")).json).toMatchObject({ passage: "João 1", note: "Um capítulo por dia" });
    // 2 dias depois, o capítulo 3; depois do último dia, o plano some
    expect(await getGroupReading(ana.id, addDays(dayKey(), 2))).toMatchObject({ passage: "João 3", plan: { day: 3 } });
    expect(await getGroupReading(ana.id, addDays(dayKey(), 20))).toMatchObject({ passage: "João 21", plan: { day: 21 } });
    expect(await getGroupReading(ana.id, addDays(dayKey(), 21))).toBeNull();
  });

  it("Salmos vira \"Salmo N\"; trocar para uma passagem livre tira o plano", async () => {
    const leader = await makeLeader();
    as(leader, "leader");
    expect((await call(leaderReading.PUT, "PUT", { book: "Salmos" })).json.passage).toBe("Salmo 1");
    expect((await call(leaderReading.PUT, "PUT", { passage: "Romanos 8" })).json).toMatchObject({ passage: "Romanos 8", plan: null });
    expect((await User.findById(leader.id).lean())!.reading).not.toHaveProperty("book");
  });

  it.each([
    [{ book: "Livro inventado" }, "Escolha um livro da Bíblia"],
    [{ book: "João", passage: "Romanos 8" }, "Informe a passagem ou escolha um livro"],
    [{}, "Informe a passagem ou escolha um livro"],
    [{ book: { $ne: null } }, "Escolha um livro da Bíblia"],
  ])("entrada inválida %o → 422", async (body, message) => {
    const leader = await makeLeader();
    as(leader, "leader");
    const r = await call(leaderReading.PUT, "PUT", body);
    expect(r).toMatchObject({ status: 422, json: { error: { message } } });
  });
});
