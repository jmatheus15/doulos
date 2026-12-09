/** Trocar ou redefinir a senha derruba as sessões abertas (ADR 0026). */
import { describe, expect, it, vi } from "vitest";
import { makeLeader } from "./helpers";

const mail = vi.hoisted(() => ({ sendMail: vi.fn().mockResolvedValue({}) }));
vi.mock("nodemailer", () => ({ default: { createTransport: () => mail } }));

const { authOptions } = await import("@/lib/auth");
const { changePassword, findSessionUser, verifyCredentials } = await import("@/lib/services/users");
const { requestPasswordReset, resetPassword } = await import("@/lib/services/password-reset");

describe("versão da sessão", () => {
  it("o login grava a versão no JWT e na sessão", async () => {
    const { jwt, session } = authOptions.callbacks!;
    const token = await jwt!({ token: {}, user: { id: "1", role: "leader", version: 3 } } as never);
    expect(token.version).toBe(3);
    const s = await session!({ session: { user: {} }, token } as never);
    expect((s as { version?: number }).version).toBe(3);
  });

  it("trocar a senha invalida o JWT antigo; o login novo vale", async () => {
    const leader = await makeLeader();
    expect(await findSessionUser(leader.id, 0)).not.toBeNull();
    await changePassword(leader.id, { currentPassword: "senha1234", newPassword: "novaSenha99" });
    expect(await findSessionUser(leader.id, 0)).toBeNull(); // sessão aberta em outro aparelho cai
    const again = await verifyCredentials({ email: leader.email, password: "novaSenha99" });
    expect(again?.version).toBe(1);
    expect(await findSessionUser(leader.id, again!.version)).not.toBeNull();
  });

  it("redefinir a senha pelo e-mail também derruba quem estava logado", async () => {
    process.env.GMAIL_USER = "doulos.app@gmail.com";
    process.env.GMAIL_APP_PASSWORD = "senha-de-app-de-teste";
    const leader = await makeLeader();
    await requestPasswordReset({ email: leader.email });
    const token = mail.sendMail.mock.calls.at(-1)![0].text.match(/token=([A-Za-z0-9_-]+)/)[1];
    await resetPassword({ token, password: "novaSenha99" });
    expect(await findSessionUser(leader.id, 0)).toBeNull();
  });

  it("token antigo sem versão (de antes desta mudança) continua valendo até a primeira troca de senha", async () => {
    const leader = await makeLeader();
    expect(await findSessionUser(leader.id)).not.toBeNull();
  });
});
