/** Cuidado entre o grupo (ADR 0026): "estou orando por você" e o próximo encontro. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const praying = await import("@/app/api/prayers/[id]/praying/route");
const meeting = await import("@/app/api/meeting/route");
const leaderMeeting = await import("@/app/api/leader/meeting/route");
const me = await import("@/app/api/me/route");
const { createPrayer, listPrayers, listGroupPrayers, listLeaderPrayers } = await import("@/lib/services/prayers");
const { addDays, dayKey } = await import("@/lib/dates");
const { Prayer } = await import("@/models/Prayer");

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

describe("estou orando por você", () => {
  it("irmão do grupo ora pelo pedido do mural; o autor vê quem está orando", async () => {
    const leader = await makeLeader("Pr. Marcos");
    const ana = await makeDisciple(leader.inviteCode, "Ana");
    const bruno = await makeDisciple(leader.inviteCode, "Bruno");
    const p = await createPrayer(ana.id, { text: "Pela saúde da minha avó", visibility: "group" });

    as(bruno, "disciple");
    expect((await call(praying.PUT, "PUT", { praying: true }, { id: p.id })).json).toEqual({ praying: true, count: 1 });
    expect((await call(praying.PUT, "PUT", { praying: true }, { id: p.id })).json.count).toBe(1); // não conta duas vezes
    as(leader, "leader");
    await call(praying.PUT, "PUT", { praying: true }, { id: p.id });

    const [mine] = await listPrayers(ana.id);
    expect(mine).toMatchObject({ praying: expect.arrayContaining(["Bruno", "Pr. Marcos"]), prayingByMe: false });
    const wall = await listGroupPrayers(bruno.id);
    expect(wall[0]).toMatchObject({ prayingByMe: true });

    as(bruno, "disciple");
    expect((await call(praying.PUT, "PUT", { praying: false }, { id: p.id })).json).toEqual({ praying: false, count: 1 });
  });

  it("o líder pode orar por um pedido \"só para o líder\"; o líder vê que está orando", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const p = await createPrayer(ana.id, { text: "Pela conversão do meu pai", visibility: "leader" });
    as(leader, "leader");
    expect((await call(praying.PUT, "PUT", { praying: true }, { id: p.id })).status).toBe(200);
    expect((await listLeaderPrayers(leader.id))[0].prayingByMe).toBe(true);
  });

  it("apagar a conta tira a pessoa da lista de quem está orando", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const bruno = await makeDisciple(leader.inviteCode);
    const p = await createPrayer(ana.id, { text: "Por um emprego novo", visibility: "group" });
    as(bruno, "disciple");
    await call(praying.PUT, "PUT", { praying: true }, { id: p.id });
    await call(me.DELETE, "DELETE", { password: "senha1234" });
    expect((await Prayer.findById(p.id).lean())!.prayingBy).toHaveLength(0);
  });

  describe("ataques", () => {
    it("sem login 401", async () => {
      expect((await call(praying.PUT, "PUT", { praying: true }, { id: "x" })).status).toBe(401);
    });

    it("pedido \"só para o líder\" de um irmão ou de outro grupo: 404 e nada muda (IDOR)", async () => {
      const leader = await makeLeader();
      const other = await makeLeader();
      const ana = await makeDisciple(leader.inviteCode);
      const bruno = await makeDisciple(leader.inviteCode);
      const intrusa = await makeDisciple(other.inviteCode);
      const privado = await createPrayer(ana.id, { text: "Só para o líder", visibility: "leader" });
      const mural = await createPrayer(ana.id, { text: "Para o grupo", visibility: "group" });

      as(bruno, "disciple");
      expect((await call(praying.PUT, "PUT", { praying: true }, { id: privado.id })).status).toBe(404);
      as(intrusa, "disciple");
      expect((await call(praying.PUT, "PUT", { praying: true }, { id: mural.id })).status).toBe(404);
      as(other, "leader");
      expect((await call(praying.PUT, "PUT", { praying: true }, { id: mural.id })).status).toBe(404);
      expect((await call(praying.PUT, "PUT", { praying: true }, { id: "nao-e-id" })).status).toBe(404);
      expect(await Prayer.countDocuments({ prayingBy: { $ne: [] } })).toBe(0);
    });

    it("valor que não é booleano ou objeto de injeção é 422", async () => {
      const leader = await makeLeader();
      const ana = await makeDisciple(leader.inviteCode);
      const p = await createPrayer(ana.id, { text: "Pedido", visibility: "group" });
      as(leader, "leader");
      expect((await call(praying.PUT, "PUT", { praying: "sim" }, { id: p.id })).status).toBe(422);
      expect((await call(praying.PUT, "PUT", { praying: { $ne: null } }, { id: p.id })).status).toBe(422);
    });
  });
});

describe("próximo encontro", () => {
  const next = () => ({ date: addDays(dayKey(), 3), time: "19:30", place: "Casa do Pr. Marcos" });

  it("o líder marca e o grupo vê; tirar volta a null", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    expect((await call(leaderMeeting.PUT, "PUT", { ...next(), place: "  Casa do Pr. Marcos  " })).json).toEqual(next());
    as(ana, "disciple");
    expect((await call(meeting.GET, "GET")).json).toEqual(next());
    as(leader, "leader");
    expect((await call(leaderMeeting.DELETE, "DELETE")).status).toBe(204);
    as(ana, "disciple");
    expect((await call(meeting.GET, "GET")).json).toBeNull();
  });

  it("encontro de hoje ainda aparece; o que já passou some sozinho", async () => {
    const leader = await makeLeader();
    const { User } = await import("@/models/User");
    await User.updateOne({ _id: leader.id }, { $set: { meeting: { ...next(), date: dayKey() } } });
    as(leader, "leader");
    expect((await call(meeting.GET, "GET")).json.date).toBe(dayKey());
    await User.updateOne({ _id: leader.id }, { $set: { meeting: { ...next(), date: addDays(dayKey(), -1) } } });
    expect((await call(meeting.GET, "GET")).json).toBeNull();
  });

  it("outro grupo não vê o encontro", async () => {
    const leader = await makeLeader();
    const other = await makeLeader();
    const bia = await makeDisciple(other.inviteCode);
    as(leader, "leader");
    await call(leaderMeeting.PUT, "PUT", next());
    as(bia, "disciple");
    expect((await call(meeting.GET, "GET")).json).toBeNull();
  });

  describe("ataques", () => {
    it("sem login 401; discípulo não marca encontro (403)", async () => {
      expect((await call(meeting.GET, "GET")).status).toBe(401);
      expect((await call(leaderMeeting.PUT, "PUT", next())).status).toBe(401);
      const leader = await makeLeader();
      const ana = await makeDisciple(leader.inviteCode);
      as(ana, "disciple");
      expect((await call(leaderMeeting.PUT, "PUT", next())).status).toBe(403);
      expect((await call(leaderMeeting.DELETE, "DELETE")).status).toBe(403);
    });

    it.each([
      [{ date: "2026-02-30" }, "Data inválida"],
      [{ date: "ontem" }, "Data inválida"],
      [{ date: addDays(dayKey(), -1) }, "Escolha uma data a partir de hoje"],
      [{ time: "25:00" }, "Horário inválido"],
      [{ place: "x" }, "Informe o local"],
      [{ place: { $ne: null } }, "Informe o local"],
    ])("entrada inválida %o → 422 (%s)", async (patch, message) => {
      const leader = await makeLeader();
      as(leader, "leader");
      const r = await call(leaderMeeting.PUT, "PUT", { ...next(), ...patch });
      expect(r.status).toBe(422);
      expect(r.json.error.message).toBe(message);
    });
  });
});
