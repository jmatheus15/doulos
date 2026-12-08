/** Redefinição de senha por e-mail (ADR 0022): fluxo completo e ataques. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeLeader } from "./helpers";

const mail = vi.hoisted(() => ({ sendMail: vi.fn() }));
vi.mock("nodemailer", () => ({ default: { createTransport: () => mail } }));

const request = await import("@/app/api/password-resets/route");
const confirm = await import("@/app/api/password-resets/confirm/route");
const { verifyCredentials, LOCK_MINUTES } = await import("@/lib/services/users");
const { User } = await import("@/models/User");

type H = (req: Request, ctx: { params: Promise<never> }) => Promise<Response>;
async function call(h: unknown, body: unknown, headers: Record<string, string> = {}) {
  const res = await (h as H)(
    new Request("http://localhost/api/x", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) }),
    { params: Promise.resolve({} as never) },
  );
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

/** Token do último e-mail enviado. */
const lastToken = () => {
  const text: string = mail.sendMail.mock.calls.at(-1)![0].text;
  return text.match(/token=([A-Za-z0-9_-]+)/)![1];
};

beforeEach(() => {
  mail.sendMail.mockReset().mockResolvedValue({});
  process.env.GMAIL_USER = "doulos.app@gmail.com";
  process.env.GMAIL_APP_PASSWORD = "senha-de-app-de-teste";
  process.env.NEXTAUTH_URL = "https://doulos.example";
});

describe("redefinir senha", () => {
  it("manda o link, troca a senha com ele e o link não vale de novo", async () => {
    const leader = await makeLeader();
    expect((await call(request.POST, { email: leader.email.toUpperCase() })).status).toBe(204);

    expect(mail.sendMail).toHaveBeenCalledTimes(1);
    const sent = mail.sendMail.mock.calls[0][0];
    expect(sent).toMatchObject({ to: leader.email, from: "Doulos <doulos.app@gmail.com>" });
    expect(sent.text).toContain("https://doulos.example/redefinir-senha?token=");

    const token = lastToken();
    expect((await call(confirm.POST, { token, password: "novaSenha99" })).status).toBe(204);
    expect(await verifyCredentials({ email: leader.email, password: "novaSenha99" })).not.toBeNull();
    expect(await verifyCredentials({ email: leader.email, password: "senha1234" })).toBeNull();

    const again = await call(confirm.POST, { token, password: "outraSenha77" });
    expect(again).toMatchObject({ status: 422, json: { error: { message: "Link inválido ou expirado. Peça um novo." } } });
  });

  it("e-mail sem conta: mesma resposta 204 e nenhum e-mail enviado (enumeração)", async () => {
    expect((await call(request.POST, { email: "ninguem@teste.com" })).status).toBe(204);
    expect(mail.sendMail).not.toHaveBeenCalled();
  });

  it("guarda só o hash do token, nunca o token", async () => {
    const leader = await makeLeader();
    await call(request.POST, { email: leader.email });
    const doc = await User.findById(leader.id).select("+resetTokenHash").lean();
    expect(doc!.resetTokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(doc!.resetTokenHash).not.toBe(lastToken());
  });

  it("um pedido a cada 2 minutos por conta (não lota a caixa de ninguém)", async () => {
    const leader = await makeLeader();
    await call(request.POST, { email: leader.email });
    expect((await call(request.POST, { email: leader.email })).status).toBe(204);
    expect(mail.sendMail).toHaveBeenCalledTimes(1);
  });

  it("link vencido não vale", async () => {
    const leader = await makeLeader();
    await call(request.POST, { email: leader.email });
    await User.updateOne({ _id: leader.id }, { $set: { resetTokenExpires: new Date(Date.now() - 1000) } });
    expect((await call(confirm.POST, { token: lastToken(), password: "novaSenha99" })).status).toBe(422);
  });

  it("a nova senha desbloqueia a conta presa pela força bruta", async () => {
    const leader = await makeLeader();
    await User.updateOne({ _id: leader.id }, { $set: { lockUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } });
    await call(request.POST, { email: leader.email });
    await call(confirm.POST, { token: lastToken(), password: "novaSenha99" });
    expect(await verifyCredentials({ email: leader.email, password: "novaSenha99" })).not.toBeNull();
  });

  it("falha do Gmail: mesma resposta 204 e o pedido fica liberado para tentar de novo", async () => {
    const leader = await makeLeader();
    mail.sendMail.mockRejectedValueOnce(new Error("smtp fora do ar"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await call(request.POST, { email: leader.email })).status).toBe(204);
    expect((await call(request.POST, { email: leader.email })).status).toBe(204);
    expect(mail.sendMail).toHaveBeenCalledTimes(2);
  });

  it("sem Gmail configurado responde 503 para qualquer e-mail (não revela quem tem conta)", async () => {
    delete process.env.GMAIL_APP_PASSWORD;
    const leader = await makeLeader();
    expect((await call(request.POST, { email: leader.email })).json.error.code).toBe("email_not_configured");
    expect((await call(request.POST, { email: "ninguem@teste.com" })).status).toBe(503);
  });

  describe("ataques", () => {
    it("o link usa o endereço configurado, nunca o Host da requisição (envenenamento do link)", async () => {
      const leader = await makeLeader();
      await call(request.POST, { email: leader.email }, { host: "evil.com", "x-forwarded-host": "evil.com" });
      expect(mail.sendMail.mock.calls[0][0].text).not.toContain("evil.com");
    });

    it("injeção NoSQL no e-mail ou no token é 422", async () => {
      expect((await call(request.POST, { email: { $ne: null } })).status).toBe(422);
      expect((await call(confirm.POST, { token: { $ne: null }, password: "novaSenha99" })).status).toBe(422);
      expect(mail.sendMail).not.toHaveBeenCalled();
    });

    it("token inventado ou com formato errado é 422", async () => {
      expect((await call(confirm.POST, { token: "a".repeat(43), password: "novaSenha99" })).status).toBe(422);
      expect((await call(confirm.POST, { token: "curto", password: "novaSenha99" })).status).toBe(422);
    });

    it("senha nova fraca é 422 e o token continua valendo", async () => {
      const leader = await makeLeader();
      await call(request.POST, { email: leader.email });
      const token = lastToken();
      expect((await call(confirm.POST, { token, password: "123" })).status).toBe(422);
      expect((await call(confirm.POST, { token, password: "novaSenha99" })).status).toBe(204);
    });
  });
});
