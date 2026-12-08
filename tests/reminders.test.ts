/** Lembretes no navegador (ADR 0019): inscrições, envio diário, SSRF e o cron. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

const push = vi.hoisted(() => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
vi.mock("web-push", () => push);

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const subscriptions = await import("@/app/api/push/subscriptions/route");
const cron = await import("@/app/api/cron/reminders/route");
const { sendDailyReminders, subscribePush, unsubscribePush, REMINDER } = await import("@/lib/services/reminders");
const { saveTodayDevotional } = await import("@/lib/services/devotionals");
const { deleteAccount } = await import("@/lib/services/users");
const { isPushEndpoint } = await import("@/lib/validation");
const { PushSubscription } = await import("@/models/PushSubscription");

const sub = (n: number, host = "fcm.googleapis.com") => ({
  endpoint: `https://${host}/fcm/send/aparelho-${n}`,
  keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" },
});

type H = (req: Request, ctx: { params: Promise<never> }) => Promise<Response>;
async function call(h: unknown, method: string, { body, headers = {} }: { body?: unknown; headers?: Record<string, string> } = {}) {
  const init: RequestInit = { method, headers: { ...headers, ...(body !== undefined ? { "content-type": "application/json" } : {}) } };
  if (body !== undefined) init.body = JSON.stringify(body);
  const res = await (h as H)(new Request("http://localhost/api/x", init), { params: Promise.resolve({} as never) });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

beforeEach(() => {
  session.user = null;
  push.sendNotification.mockReset().mockResolvedValue({ statusCode: 201 });
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "chave-publica-de-teste";
  process.env.VAPID_PRIVATE_KEY = "chave-privada-de-teste";
  process.env.VAPID_SUBJECT = "https://doulos-sigma.vercel.app";
  process.env.CRON_SECRET = "segredo-do-cron";
});

describe("inscrições de push", () => {
  it("guarda a inscrição; o mesmo aparelho usado por outra pessoa passa a ser dela", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode);
    const bruno = await makeDisciple(inviteCode);
    await subscribePush(ana.id, sub(1));
    await subscribePush(bruno.id, sub(1));
    const all = await PushSubscription.find().lean();
    expect(all).toHaveLength(1);
    expect(String(all[0].user)).toBe(bruno.id);
  });

  it("desativar só apaga a inscrição do próprio usuário", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode);
    const bruno = await makeDisciple(inviteCode);
    await subscribePush(ana.id, sub(1));
    await unsubscribePush(bruno.id, { endpoint: sub(1).endpoint });
    expect(await PushSubscription.countDocuments()).toBe(1);
    await unsubscribePush(ana.id, { endpoint: sub(1).endpoint });
    expect(await PushSubscription.countDocuments()).toBe(0);
  });

  it("apagar a conta apaga as inscrições", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode);
    await subscribePush(ana.id, sub(1));
    await deleteAccount(ana.id, { password: "senha1234" });
    expect(await PushSubscription.countDocuments()).toBe(0);
  });
});

describe("SSRF: só serviços de push conhecidos", () => {
  it.each([
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://web.push.apple.com/abc",
    "https://wns2-par02p.notify.windows.com/w/?token=abc",
  ])("aceita %s", (url) => expect(isPushEndpoint(url)).toBe(true));

  it.each([
    "http://fcm.googleapis.com/fcm/send/abc", // sem TLS
    "https://169.254.169.254/latest/meta-data", // metadados da nuvem
    "https://localhost:27017/",
    "https://fcm.googleapis.com.evil.com/x", // sufixo enganoso
    "https://evilnotify.windows.com/x",
    "javascript:alert(1)",
    "não é url",
  ])("recusa %s", (url) => expect(isPushEndpoint(url)).toBe(false));

  it("a API responde 422 para endpoint interno e não guarda nada", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode);
    session.user = { id: ana.id, email: ana.email, name: "Ana", role: "disciple" };
    const r = await call(subscriptions.POST, "POST", { body: { ...sub(1), endpoint: "https://169.254.169.254/latest/meta-data" } });
    expect(r.json.error).toEqual({ code: "validation_error", message: "Serviço de notificação não suportado" });
    expect(await PushSubscription.countDocuments()).toBe(0);
  });
});

describe("lembrete diário", () => {
  it("avisa só discípulos que ainda não fizeram o devocional hoje", async () => {
    const leader = await makeLeader();
    const fez = await makeDisciple(leader.inviteCode);
    const naoFez = await makeDisciple(leader.inviteCode);
    await saveTodayDevotional(fez.id, validDevotional);
    await subscribePush(fez.id, sub(1));
    await subscribePush(naoFez.id, sub(2));
    await PushSubscription.create({ user: leader.id, ...sub(3) }); // líder não recebe lembrete de devocional

    const r = await sendDailyReminders();
    expect(r).toMatchObject({ subscriptions: 1, sent: 1, removed: 0, failed: 0 });
    expect(push.sendNotification).toHaveBeenCalledTimes(1);
    const [target, payload] = push.sendNotification.mock.calls[0];
    expect(target.endpoint).toBe(sub(2).endpoint);
    expect(JSON.parse(payload)).toEqual(REMINDER);
  });

  it("apaga inscrições vencidas (410/404) e mantém as que falharam por outro motivo", async () => {
    const { inviteCode } = await makeLeader();
    const a = await makeDisciple(inviteCode);
    const b = await makeDisciple(inviteCode);
    await subscribePush(a.id, sub(1));
    await subscribePush(b.id, sub(2));
    push.sendNotification.mockImplementation(async (s: { endpoint: string }) => {
      throw Object.assign(new Error("push"), { statusCode: s.endpoint.endsWith("aparelho-1") ? 410 : 500 });
    });
    expect(await sendDailyReminders()).toMatchObject({ sent: 0, removed: 1, failed: 1 });
    expect((await PushSubscription.find().lean()).map((s) => s.endpoint)).toEqual([sub(2).endpoint]);
  });

  it("sem as chaves configuradas responde 503 em vez de quebrar", async () => {
    delete process.env.VAPID_PRIVATE_KEY;
    const r = await call(cron.GET, "GET", { headers: { authorization: "Bearer segredo-do-cron" } });
    expect(r).toMatchObject({ status: 503, json: { error: { code: "push_not_configured" } } });
  });
});

describe("rotas", () => {
  it("POST/DELETE de inscrição: 401 sem login, 403 para líder, 204 para discípulo", async () => {
    expect((await call(subscriptions.POST, "POST", { body: sub(1) })).status).toBe(401);
    const leader = await makeLeader();
    session.user = { id: leader.id, email: leader.email, name: "L", role: "leader" };
    expect((await call(subscriptions.POST, "POST", { body: sub(1) })).status).toBe(403);
    const ana = await makeDisciple(leader.inviteCode);
    session.user = { id: ana.id, email: ana.email, name: "Ana", role: "disciple" };
    expect((await call(subscriptions.POST, "POST", { body: sub(1) })).status).toBe(204);
    expect((await call(subscriptions.DELETE, "DELETE", { body: { endpoint: sub(1).endpoint } })).status).toBe(204);
  });

  it("cron: 401 sem segredo ou com segredo errado; 200 com o segredo certo", async () => {
    expect((await call(cron.GET, "GET")).status).toBe(401);
    expect((await call(cron.GET, "GET", { headers: { authorization: "Bearer chute" } })).status).toBe(401);
    expect((await call(cron.GET, "GET", { headers: { authorization: "segredo-do-cron" } })).status).toBe(401);
    const ok = await call(cron.GET, "GET", { headers: { authorization: "Bearer segredo-do-cron" } });
    expect(ok.status).toBe(200);
    expect(ok.json).toMatchObject({ sent: 0 });
  });

  it("cron sem CRON_SECRET configurado recusa tudo (nunca fica aberto)", async () => {
    delete process.env.CRON_SECRET;
    expect((await call(cron.GET, "GET", { headers: { authorization: "Bearer " } })).status).toBe(401);
    expect((await call(cron.GET, "GET", { headers: { authorization: "Bearer undefined" } })).status).toBe(401);
  });
});
