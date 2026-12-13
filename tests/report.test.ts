/** Relatório do mês (ADR 0034): contagens por discípulo, limites do mês, planilha e ataques. */
import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const reportRoute = await import("@/app/api/leader/report/route");
const { getMonthlyReport, reportCsv } = await import("@/lib/services/report");
const { Attendance } = await import("@/models/Attendance");
const { Devotional } = await import("@/models/Devotional");
const { LessonProgress } = await import("@/models/LessonProgress");
const { Prayer } = await import("@/models/Prayer");
const { User } = await import("@/models/User");

const get = async (query = "") => {
  const res = await (reportRoute.GET as (r: Request, c: { params: Promise<never> }) => Promise<Response>)(
    new Request(`http://localhost/api/leader/report${query}`),
    { params: Promise.resolve({} as never) },
  );
  return res;
};
const as = (u: { id: string; email: string }, role: SessionUser["role"]) => (session.user = { id: u.id, email: u.email, name: "x", role });
const dev = (user: string, date: string) => Devotional.create({ user, date, reflection: "Deus falou comigo hoje." });

beforeEach(() => {
  session.user = null;
});

async function group() {
  const leader = await makeLeader();
  await User.collection.updateOne({ _id: new Types.ObjectId(leader.id) }, { $set: { createdAt: new Date("2026-01-10T12:00:00Z") } });
  const ana = await makeDisciple(leader.inviteCode, "Ana");
  const bruno = await makeDisciple(leader.inviteCode, "Bruno");
  return { leader, ana, bruno };
}

describe("relatório do mês", () => {
  it("conta só o mês pedido, no fuso de Brasília, por discípulo e no total", async () => {
    const { leader, ana, bruno } = await group();
    const outsider = await makeDisciple((await makeLeader()).inviteCode);
    await Promise.all([dev(ana.id, "2026-11-01"), dev(ana.id, "2026-11-30"), dev(ana.id, "2026-10-31"), dev(ana.id, "2026-12-01"), dev(bruno.id, "2026-11-15"), dev(outsider.id, "2026-11-15")]);
    await Attendance.create([
      { leader: leader.id, date: "2026-11-05", present: [ana.id, bruno.id] },
      { leader: leader.id, date: "2026-11-12", present: [ana.id] },
      { leader: leader.id, date: "2026-12-03", present: [ana.id] },
    ]);
    await Prayer.create([
      { user: ana.id, text: "Pela família", createdAt: new Date("2026-11-01T03:00:00Z") }, // 00h de 1º/11 em Brasília: conta
      { user: ana.id, text: "Pelo emprego", createdAt: new Date("2026-11-01T02:59:00Z") }, // ainda 31/10 em Brasília
      { user: bruno.id, text: "Pela saúde", createdAt: new Date("2026-10-20T12:00:00Z"), answered: true, answeredAt: new Date("2026-11-20T12:00:00Z") },
    ]);
    await LessonProgress.create({ user: bruno.id, lesson: "quem-e-jesus", answer: "Resposta", completedAt: new Date("2026-11-30T23:00:00Z") });

    const r = await getMonthlyReport(leader.id, "2026-11", "2026-12-13");
    expect(r).toMatchObject({ month: "2026-11", label: "novembro de 2026", days: 30, meetings: 2, prev: "2026-10", next: "2026-12" });
    expect(r.disciples).toEqual([
      { id: ana.id, name: "Ana", devotionals: 2, attended: 2, prayersOpened: 1, prayersAnswered: 0, lessons: 0 },
      { id: bruno.id, name: "Bruno", devotionals: 1, attended: 1, prayersOpened: 0, prayersAnswered: 1, lessons: 1 },
    ]);
    expect(r.totals).toEqual({ devotionals: 3, attended: 3, prayersOpened: 1, prayersAnswered: 1, lessons: 1 });
  });

  it("mês atual conta até hoje e não tem próximo; o primeiro mês do líder não tem anterior", async () => {
    const { leader } = await group();
    expect(await getMonthlyReport(leader.id, undefined, "2026-12-13")).toMatchObject({ month: "2026-12", days: 13, next: null, prev: "2026-11" });
    expect(await getMonthlyReport(leader.id, "2026-01", "2026-12-13")).toMatchObject({ days: 31, prev: null, next: "2026-02" });
    expect((await getMonthlyReport(leader.id, "2026-02", "2026-12-13")).days).toBe(28);
  });

  it("planilha: BOM, ponto e vírgula, total e nome que parece fórmula neutralizado (injeção de CSV)", async () => {
    const { leader } = await group();
    await makeDisciple((await User.findById(leader.id).lean())!.inviteCode!, '=HYPERLINK("http://mal.com";"x")');
    const csv = reportCsv(await getMonthlyReport(leader.id, "2026-11", "2026-12-13"));
    expect(csv.startsWith("﻿Discípulo;Dias com devocional (de 30)")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""http://mal.com"";""x"")";0;0;0;0;0`);
    expect(csv.trim().split("\r\n").at(-1)).toBe("Total do grupo;0;0;0;0;0");
  });
});

describe("rota do relatório", () => {
  it("JSON por padrão; format=csv baixa a planilha", async () => {
    const { leader } = await group();
    as(leader, "leader");
    const json = await get("?month=2026-11");
    expect(json.status).toBe(200);
    expect((await json.json()).disciples).toHaveLength(2);
    const csv = await get("?month=2026-11&format=csv");
    expect(csv.headers.get("content-type")).toContain("text/csv");
    expect(csv.headers.get("content-disposition")).toBe('attachment; filename="doulos-relatorio-2026-11.csv"');
  });

  it("401 sem login, 403 discípulo, 422 mês inválido ou futuro; só os discípulos do próprio líder", async () => {
    expect((await get()).status).toBe(401);
    const { leader, ana } = await group();
    as(ana, "disciple");
    expect((await get()).status).toBe(403);
    as(leader, "leader");
    for (const q of ["?month=2026-13", "?month=abc", "?month=2026-1", "?month=2999-01"]) expect((await get(q)).status).toBe(422);
    const other = await makeLeader();
    as(other, "leader");
    expect((await (await get()).json()).disciples).toEqual([]);
  });
});
