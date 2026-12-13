/** Lembretes no navegador (ADR 0019): inscrições, envio diário, SSRF e o cron. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

const push = vi.hoisted(() => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
vi.mock("web-push", () => push);

const mail = vi.hoisted(() => ({ sendMail: vi.fn() }));
vi.mock("nodemailer", () => ({ default: { createTransport: () => mail } }));

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const subscriptions = await import("@/app/api/push/subscriptions/route");
const cron = await import("@/app/api/cron/reminders/route");
const { sendDailyReminders, subscribePush, unsubscribePush, REMINDER } = await import("@/lib/services/reminders");
const { saveTodayDevotional } = await import("@/lib/services/devotionals");
const { dayKey } = await import("@/lib/dates");
/** Hoje às 20h30 de Brasília: a hora padrão do lembrete (ADR 0053). */
const at20 = () => new Date(`${dayKey()}T23:30:00Z`);
const { deleteAccount } = await import("@/lib/services/users");
const { isPushEndpoint } = await import("@/lib/validation");
const me = await import("@/app/api/me/route");
const { User } = await import("@/models/User");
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
  delete process.env.GMAIL_USER;
  delete process.env.GMAIL_APP_PASSWORD;
  mail.sendMail.mockReset().mockResolvedValue({});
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

    const r = await sendDailyReminders(at20());
    expect(r).toMatchObject({ subscriptions: 1, sent: 1, removed: 0, failed: 0 });
    // No domingo o líder também recebe o resumo da semana (ADR 0046): aqui só contam os lembretes de devocional
    const reminders = push.sendNotification.mock.calls.filter(([, payload]) => JSON.parse(payload).title === REMINDER.title);
    expect(reminders).toHaveLength(1);
    const [target, payload] = reminders[0];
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
    expect(await sendDailyReminders(at20())).toMatchObject({ sent: 0, removed: 1, failed: 1 });
    expect((await PushSubscription.find().lean()).map((s) => s.endpoint)).toEqual([sub(2).endpoint]);
  });

  it("sem nenhum canal configurado responde 503 em vez de quebrar", async () => {
    delete process.env.VAPID_PRIVATE_KEY;
    const r = await call(cron.GET, "GET", { headers: { authorization: "Bearer segredo-do-cron" } });
    expect(r).toMatchObject({ status: 503, json: { error: { code: "reminders_not_configured" } } });
  });
});

describe("lembrete por e-mail (ADR 0022)", () => {
  beforeEach(() => {
    process.env.GMAIL_USER = "doulos.app@gmail.com";
    process.env.GMAIL_APP_PASSWORD = "senha-de-app-de-teste";
    process.env.NEXTAUTH_URL = "https://doulos.example";
  });

  it("só vai para quem pediu e ainda não fez o devocional hoje", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode, "Ana Clara"); // pediu, não fez → recebe
    const bia = await makeDisciple(inviteCode); // pediu, já fez → não recebe
    await makeDisciple(inviteCode); // não pediu → não recebe
    await User.updateMany({ _id: { $in: [ana.id, bia.id] } }, { $set: { emailReminders: true } });
    await saveTodayDevotional(bia.id, validDevotional);

    expect(await sendDailyReminders(at20())).toMatchObject({ emails: 1, emailsSent: 1, emailsFailed: 0 });
    const sent = mail.sendMail.mock.calls[0][0];
    expect(sent).toMatchObject({ to: ana.email, subject: REMINDER.title });
    expect(sent.text).toContain("Olá, Ana!");
    expect(sent.text).toContain("https://doulos.example/discipulo");
    expect(sent.text).toContain("https://doulos.example/conta");
  });

  it("funciona só com o e-mail configurado (sem as chaves de push) e conta as falhas", async () => {
    delete process.env.VAPID_PRIVATE_KEY;
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode);
    await User.updateOne({ _id: ana.id }, { $set: { emailReminders: true } });
    mail.sendMail.mockRejectedValueOnce(new Error("smtp"));
    const r = await sendDailyReminders(at20());
    expect(r).toMatchObject({ emails: 1, emailsSent: 0, emailsFailed: 1 });
    expect(r).not.toHaveProperty("subscriptions");
  });

  it("o discípulo liga e desliga pelo PATCH /api/me; valor que não é booleano é 422", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode, "Ana Clara");
    session.user = { id: ana.id, email: ana.email, name: "Ana", role: "disciple" };
    const on = await call(me.PATCH, "PATCH", { body: { emailReminders: true } });
    expect(on.json).toMatchObject({ emailReminders: true, name: "Ana Clara" });
    expect((await call(me.PATCH, "PATCH", { body: { emailReminders: "sim" } })).status).toBe(422);
    expect((await call(me.PATCH, "PATCH", { body: { emailReminders: false } })).json.emailReminders).toBe(false);
    expect((await call(me.PATCH, "PATCH", { body: {} })).status).toBe(422);
  });
});

describe("rotas", () => {
  it("POST/DELETE de inscrição: 401 sem login, 204 para discípulo e para líder (avisos de cuidado, ADR 0027)", async () => {
    expect((await call(subscriptions.POST, "POST", { body: sub(1) })).status).toBe(401);
    const leader = await makeLeader();
    session.user = { id: leader.id, email: leader.email, name: "L", role: "leader" };
    expect((await call(subscriptions.POST, "POST", { body: sub(2) })).status).toBe(204);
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
