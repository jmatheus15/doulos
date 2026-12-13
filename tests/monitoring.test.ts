/** Monitoramento de erros (ADR 0035): registro agrupado, e-mail com limite, privacidade e rota do navegador. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeLeader } from "./helpers";

const mail = vi.hoisted(() => ({ sendMail: vi.fn() }));
vi.mock("nodemailer", () => ({ default: { createTransport: () => mail } }));
const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const errorsRoute = await import("@/app/api/errors/route");
const { onRequestError } = await import("@/instrumentation");
const { errorResponse } = await import("@/lib/api/handler");
const { reportError, ALERTS_PER_DAY } = await import("@/lib/services/monitoring");
const { ErrorLog } = await import("@/models/ErrorLog");

const post = async (body: unknown) => {
  const res = await (errorsRoute.POST as (r: Request, c: { params: Promise<never> }) => Promise<Response>)(
    new Request("http://localhost/api/errors", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    { params: Promise.resolve({} as never) },
  );
  return res.status;
};

beforeEach(() => {
  session.user = null;
  mail.sendMail.mockReset().mockResolvedValue({});
  process.env.GMAIL_USER = "doulos.app@gmail.com";
  process.env.GMAIL_APP_PASSWORD = "abcd efgh ijkl mnop";
  delete process.env.ALERT_EMAIL;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("registro de erros", () => {
  it("agrupa o mesmo erro, conta as vezes e manda um e-mail só por dia", async () => {
    for (let i = 0; i < 3; i++) await reportError(new Error("Cannot read properties of undefined"), { source: "server", where: "/lider?mes=2026-11" });
    const logs = await ErrorLog.find().lean();
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({ count: 3, where: "/lider", source: "server" });
    expect(mail.sendMail).toHaveBeenCalledTimes(1);
    expect(mail.sendMail.mock.calls[0][0]).toMatchObject({ to: "doulos.app@gmail.com", subject: "[Doulos] Erro: Cannot read properties of undefined" });
  });

  it("o caminho é guardado sem a query (o link de senha leva o token)", async () => {
    await reportError(new Error("x"), { source: "server", where: "/redefinir-senha?token=segredo123" });
    expect(JSON.stringify(await ErrorLog.find().lean())).not.toContain("segredo123");
    expect(mail.sendMail.mock.calls[0][0].text).not.toContain("segredo123");
  });

  it("ALERT_EMAIL muda o destinatário; sem Gmail configurado, só registra", async () => {
    process.env.ALERT_EMAIL = "dev@exemplo.com";
    await reportError(new Error("a"), { source: "server", where: "/" });
    expect(mail.sendMail.mock.calls[0][0].to).toBe("dev@exemplo.com");
    delete process.env.GMAIL_USER;
    await reportError(new Error("b"), { source: "server", where: "/" });
    expect(mail.sendMail).toHaveBeenCalledTimes(1);
    expect(await ErrorLog.countDocuments()).toBe(2);
  });

  it(`no máximo ${ALERTS_PER_DAY} e-mails de erro por dia, mesmo com erros diferentes`, async () => {
    for (let i = 0; i < ALERTS_PER_DAY + 5; i++) await reportError(new Error(`erro ${i}`), { source: "server", where: "/" });
    expect(mail.sendMail).toHaveBeenCalledTimes(ALERTS_PER_DAY);
  });

  it("nunca lança: falha no envio do e-mail não derruba quem chamou", async () => {
    mail.sendMail.mockRejectedValue(new Error("EAUTH"));
    await expect(reportError(new Error("x"), { source: "server", where: "/" })).resolves.toBeUndefined();
  });

  it("erro inesperado da API vira 500 genérico e fica registrado com a rota", async () => {
    const res = await errorResponse(new Error("MongoServerError: senha xyz"), "/api/prayers");
    expect(res.status).toBe(500);
    expect(await ErrorLog.findOne({ where: "/api/prayers" }).lean()).not.toBeNull();
  });

  it("instrumentation.ts registra erros de página do servidor", async () => {
    process.env.NEXT_RUNTIME = "nodejs";
    await onRequestError(new Error("render quebrou"), { path: "/discipulo?x=1", method: "GET", headers: {} }, {} as never);
    expect(await ErrorLog.findOne({ message: "render quebrou" }).lean()).toMatchObject({ where: "/discipulo" });
  });
});

describe("rota do navegador", () => {
  it("401 sem login; 204 registra; com digest não duplica (já veio do servidor); 422 inválido", async () => {
    expect(await post({ message: "x", path: "/" })).toBe(401);
    const leader = await makeLeader();
    session.user = { id: leader.id, email: leader.email, name: "x", role: "leader" };
    expect(await post({ message: "Hydration failed", path: "/discipulo" })).toBe(204);
    expect(await ErrorLog.findOne({ source: "client" }).lean()).toMatchObject({ message: "Hydration failed", where: "/discipulo" });
    expect(await post({ message: "do servidor", path: "/x", digest: "123" })).toBe(204);
    expect(await ErrorLog.countDocuments({ message: "do servidor" })).toBe(0);
    for (const body of [{ message: "", path: "/" }, { message: "x", path: "http://mal.com" }, { message: { $ne: 1 }, path: "/" }, { message: "x".repeat(501), path: "/" }]) {
      expect(await post(body)).toBe(422);
    }
  });
});
