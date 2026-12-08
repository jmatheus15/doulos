/** Resumo da semana do líder (ADR 0025): contas, quem sumiu, pedidos e ataques à rota. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const summaryRoute = await import("@/app/api/leader/summary/route");
const { getWeeklySummary } = await import("@/lib/services/summary");
const { createPrayer, setPrayerAnswered } = await import("@/lib/services/prayers");
const { addDays, dayKey } = await import("@/lib/dates");
const { Devotional } = await import("@/models/Devotional");
const { Prayer } = await import("@/models/Prayer");

const TODAY = "2026-11-26";
const ago = (n: number, from = TODAY) => addDays(from, -n);
const did = (user: string, ...daysAgo: number[]) =>
  Devotional.insertMany(daysAgo.map((n) => ({ user, date: ago(n), reflection: "Deus falou comigo hoje." })));

async function call(h: unknown) {
  const res = await (h as (r: Request, c: { params: Promise<never> }) => Promise<Response>)(new Request("http://localhost/api/x"), {
    params: Promise.resolve({} as never),
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

beforeEach(() => {
  session.user = null;
});

describe("resumo da semana", () => {
  it("conta devocionais por dia, compara com a semana anterior e ordena por dias feitos", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode, "Ana");
    const bia = await makeDisciple(leader.inviteCode, "Bia");
    await did(ana.id, 0, 1, 2, 3, 8); // 4 nesta semana, 1 na anterior
    await did(bia.id, 0, 6, 7, 13, 14); // 2 nesta semana (0 e 6), 2 na anterior (7 e 13); 14 fica fora

    const s = await getWeeklySummary(leader.id, TODAY);
    expect(s.disciples).toBe(2);
    expect(s.days.map((d) => d.date)).toEqual([6, 5, 4, 3, 2, 1, 0].map((n) => ago(n)));
    expect(s.days.map((d) => d.done)).toEqual([1, 0, 0, 1, 1, 1, 2]);
    expect(s).toMatchObject({ thisWeek: 6, lastWeek: 3 });
    expect(s.ranking).toEqual([
      { id: ana.id, name: "Ana", thisWeek: 4, lastWeek: 1 },
      { id: bia.id, name: "Bia", thisWeek: 2, lastWeek: 2 },
    ]);
  });

  it("precisam de atenção: 3 dias ou mais sem devocional, e quem nunca fez, primeiro os mais sumidos", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode, "Ana");
    const bia = await makeDisciple(leader.inviteCode, "Bia");
    const caio = await makeDisciple(leader.inviteCode, "Caio");
    const davi = await makeDisciple(leader.inviteCode, "Davi");
    await did(ana.id, 2); // há 2 dias: ainda não
    await did(bia.id, 3); // há 3 dias: entra
    await did(caio.id, 20); // há 20 dias: entra antes da Bia
    // Davi nunca fez: entra primeiro

    const { missing } = await getWeeklySummary(leader.id, TODAY);
    expect(missing).toEqual([
      { id: davi.id, name: "Davi", lastDate: null, days: null },
      { id: caio.id, name: "Caio", lastDate: ago(20), days: 20 },
      { id: bia.id, name: "Bia", lastDate: ago(3), days: 3 },
    ]);
  });

  it("pedidos abertos e respondidos nesta semana; desmarcar tira da conta", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const a = await createPrayer(ana.id, { text: "Pela saúde da minha avó" });
    const b = await createPrayer(ana.id, { text: "Por um emprego novo" });
    await Prayer.create({ user: ana.id, text: "Pedido antigo", createdAt: new Date(Date.now() - 30 * 864e5) });
    await setPrayerAnswered(ana.id, a.id, { answered: true });
    await setPrayerAnswered(ana.id, b.id, { answered: true });
    await setPrayerAnswered(ana.id, b.id, { answered: false });

    expect((await getWeeklySummary(leader.id, dayKey())).prayers).toEqual({ opened: 2, answered: 1 });
  });

  it("não conta discípulos de outro grupo", async () => {
    const leader = await makeLeader();
    const other = await makeLeader();
    const intrusa = await makeDisciple(other.inviteCode, "Intrusa");
    await did(intrusa.id, 0, 1, 2);
    await createPrayer(intrusa.id, { text: "Pedido de outro grupo" });

    const s = await getWeeklySummary(leader.id, TODAY);
    expect(s).toMatchObject({ disciples: 0, thisWeek: 0, lastWeek: 0, ranking: [], missing: [] });
    expect(JSON.stringify(s)).not.toContain("Intrusa");
  });

  describe("rota GET /api/leader/summary", () => {
    it("sem login 401, discípulo 403, líder 200", async () => {
      expect((await call(summaryRoute.GET)).status).toBe(401);
      const leader = await makeLeader();
      const ana = await makeDisciple(leader.inviteCode);
      session.user = { id: ana.id, email: ana.email, name: "Ana", role: "disciple" };
      expect((await call(summaryRoute.GET)).status).toBe(403);
      session.user = { id: leader.id, email: leader.email, name: "Líder", role: "leader" };
      const ok = await call(summaryRoute.GET);
      expect(ok.status).toBe(200);
      expect(ok.json.days).toHaveLength(7);
      expect(ok.json.days.at(-1).date).toBe(dayKey());
    });
  });
});
