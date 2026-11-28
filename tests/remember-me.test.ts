import { decode } from "next-auth/jwt";
import { describe, expect, it } from "vitest";
import { authOptions, REMEMBER_MAX_AGE, SHORT_MAX_AGE } from "@/lib/auth";
import { sessionCookieForBrowser } from "@/lib/remember";

const secret = "test-secret";
const sign = (remember: boolean) => authOptions.jwt!.encode!({ token: { id: "1", role: "disciple", remember }, secret, maxAge: 0 });

async function lifetime(remember: boolean) {
  const t = await decode({ token: await sign(remember), secret });
  return Number(t!.exp) - Number(t!.iat);
}

function response(token: string) {
  const headers = new Headers();
  headers.append("set-cookie", `next-auth.session-token=${token}; Path=/; Expires=Wed, 01 Jan 2099 00:00:00 GMT; HttpOnly; SameSite=Lax`);
  headers.append("set-cookie", "next-auth.csrf-token=abc; Path=/; HttpOnly");
  return new Response("{}", { status: 200, headers });
}

describe("lembrar de mim", () => {
  it("com a opção marcada, o token vale 30 dias", async () => {
    expect(await lifetime(true)).toBe(REMEMBER_MAX_AGE);
  });

  it("sem a opção, o token vale só 12 horas", async () => {
    expect(await lifetime(false)).toBe(SHORT_MAX_AGE);
  });

  it("sem a opção, o cookie vira cookie de navegador (sem Expires)", async () => {
    const res = await sessionCookieForBrowser(response(await sign(false)), secret);
    const [session, csrf] = res.headers.getSetCookie();
    expect(session).toMatch(/^next-auth\.session-token=/);
    expect(session).not.toMatch(/Expires|Max-Age/i);
    expect(session).toMatch(/HttpOnly/);
    expect(csrf).toBe("next-auth.csrf-token=abc; Path=/; HttpOnly");
  });

  it("com a opção, o cookie mantém a validade", async () => {
    const res = await sessionCookieForBrowser(response(await sign(true)), secret);
    expect(res.headers.getSetCookie()[0]).toMatch(/Expires=/);
  });

  it("cookie de logout (valor vazio) passa intacto", async () => {
    const headers = new Headers({ "set-cookie": "next-auth.session-token=; Path=/; Max-Age=0" });
    const res = await sessionCookieForBrowser(new Response(null, { headers }), secret);
    expect(res.headers.getSetCookie()[0]).toMatch(/Max-Age=0/);
  });

  it("token forjado não ganha cookie persistente", async () => {
    const res = await sessionCookieForBrowser(response("token-invalido"), secret);
    expect(res.headers.getSetCookie()[0]).not.toMatch(/Expires/);
  });
});
