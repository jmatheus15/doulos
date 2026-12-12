/** Atualizações no pedido de oração e aviso de resposta (ADR 0031). */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

const push = vi.hoisted(() => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
vi.mock("web-push", () => push);
const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const updates = await import("@/app/api/prayers/[id]/updates/route");
const prayerRoute = await import("@/app/api/prayers/[id]/route");
const { createPrayer, listGroupPrayers, setPraying, MAX_PRAYER_UPDATES } = await import("@/lib/services/prayers");
const { collectMyData } = await import("@/lib/services/export");
const { subscribePush } = await import("@/lib/services/reminders");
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
const device = (n: number) => ({
  endpoint: `https://fcm.googleapis.com/fcm/send/aparelho-${n}`,
  keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" },
});
const sent = () => push.sendNotification.mock.calls.map(([sub, body]) => [sub.endpoint.split("-").at(-1), JSON.parse(body)]);

beforeEach(() => {
  session.user = null;
  push.sendNotification.mockReset().mockResolvedValue({ statusCode: 201 });
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "chave-publica-de-teste";
  process.env.VAPID_PRIVATE_KEY = "chave-privada-de-teste";
  process.env.VAPID_SUBJECT = "https://doulos-sigma.vercel.app";
});

/** Ana pede; Bruno e o líder estão orando; Carla não. Cada um com um aparelho. */
async function scene() {
  const leader = await makeLeader("Pr. Marcos");
  const ana = await makeDisciple(leader.inviteCode, "Ana Clara");
  const bruno = await makeDisciple(leader.inviteCode, "Bruno");
  const carla = await makeDisciple(leader.inviteCode, "Carla");
  for (const [n, u] of [leader, ana, bruno, carla].entries()) await subscribePush(u.id, device(n));
  const p = await createPrayer(ana.id, { text: "Pela saúde da minha avó", visibility: "group" });
  await setPraying(bruno.id, p.id, { praying: true });
  await setPraying(leader.id, p.id, { praying: true });
  push.sendNotification.mockClear();
  return { leader, ana, bruno, carla, p };
}

describe("atualizações no pedido", () => {
  it("o autor atualiza; o grupo vê; quem está orando recebe aviso (o líder abre a tela dele)", async () => {
    const { ana, bruno, p } = await scene();
    as(ana, "disciple");
    const r = await call(updates.POST, "POST", { text: "  Minha avó saiu da UTI!  " }, { id: p.id });
    expect(r.status).toBe(201);
    expect(r.json.updates).toEqual([{ text: "Minha avó saiu da UTI!", createdAt: expect.any(String) }]);

    expect((await listGroupPrayers(bruno.id))[0].updates[0].text).toBe("Minha avó saiu da UTI!");
    expect(sent().sort()).toEqual([
      ["0", { title: "Ana Clara atualizou um pedido de oração", body: "Toque para ver.", url: "/lider/oracao" }],
      ["2", { title: "Ana Clara atualizou um pedido de oração", body: "Toque para ver.", url: "/discipulo/oracao" }],
    ]);
    expect(JSON.stringify(sent())).not.toContain("UTI"); // o texto não vai para a tela de bloqueio
  });

  it("Deus respondeu: quem está orando recebe aviso uma vez; reabrir e responder de novo não repete", async () => {
    const { ana, p } = await scene();
    as(ana, "disciple");
    await call(prayerRoute.PATCH, "PATCH", { answered: true }, { id: p.id });
    expect(sent().map(([d, x]) => [d, x.title]).sort()).toEqual([
      ["0", "Deus respondeu o pedido de Ana Clara!"],
      ["2", "Deus respondeu o pedido de Ana Clara!"],
    ]);
    push.sendNotification.mockClear();
    await call(prayerRoute.PATCH, "PATCH", { answered: true }, { id: p.id });
    expect(sent()).toEqual([]);
  });

  it("as atualizações entram na exportação de dados do autor", async () => {
    const { ana, p } = await scene();
    as(ana, "disciple");
    await call(updates.POST, "POST", { text: "Minha avó saiu da UTI!" }, { id: p.id });
    expect((await collectMyData(ana.id)).prayers[0].updates[0].text).toBe("Minha avó saiu da UTI!");
  });

  describe("ataques", () => {
    it("sem login 401; líder 403; pedido de outra pessoa ou id inválido 404 e nada muda (IDOR)", async () => {
      const { leader, bruno, p } = await scene();
      expect((await call(updates.POST, "POST", { text: "Oi" }, { id: p.id })).status).toBe(401);
      as(leader, "leader");
      expect((await call(updates.POST, "POST", { text: "Atualização do líder" }, { id: p.id })).status).toBe(403);
      as(bruno, "disciple");
      expect((await call(updates.POST, "POST", { text: "Atualização falsa" }, { id: p.id })).status).toBe(404);
      expect((await call(updates.POST, "POST", { text: "Atualização falsa" }, { id: "nao-e-id" })).status).toBe(404);
      expect((await Prayer.findById(p.id).lean())!.updates).toHaveLength(0);
    });

    it("texto vazio, longo demais ou objeto é 422", async () => {
      const { ana, p } = await scene();
      as(ana, "disciple");
      expect((await call(updates.POST, "POST", { text: "  " }, { id: p.id })).status).toBe(422);
      expect((await call(updates.POST, "POST", { text: "x".repeat(501) }, { id: p.id })).status).toBe(422);
      expect((await call(updates.POST, "POST", { text: { $ne: null } }, { id: p.id })).status).toBe(422);
    });

    it(`no máximo ${MAX_PRAYER_UPDATES} atualizações por pedido (sem crescer sem limite)`, async () => {
      const { ana, p } = await scene();
      await Prayer.updateOne({ _id: p.id }, { $set: { updates: Array.from({ length: MAX_PRAYER_UPDATES }, (_, i) => ({ text: `Atualização ${i}`, createdAt: new Date() })) } });
      as(ana, "disciple");
      const r = await call(updates.POST, "POST", { text: "Mais uma" }, { id: p.id });
      expect(r).toMatchObject({ status: 422, json: { error: { message: `Este pedido já tem ${MAX_PRAYER_UPDATES} atualizações` } } });
    });
  });
});
