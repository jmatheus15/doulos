import { decode } from "next-auth/jwt";

const SESSION_COOKIE = /^(__Secure-)?next-auth\.session-token=([^;]*)/;

/**
 * Sem "lembrar de mim", o cookie de sessão perde Expires/Max-Age e vira cookie de navegador:
 * some quando o navegador fecha. O NextAuth v4 só permite um maxAge global para o cookie.
 */
export async function sessionCookieForBrowser(res: Response, secret = process.env.NEXTAUTH_SECRET): Promise<Response> {
  const cookies = res.headers.getSetCookie();
  if (!cookies.some((c) => SESSION_COOKIE.test(c))) return res;

  const rewritten = await Promise.all(
    cookies.map(async (c) => {
      const m = c.match(SESSION_COOKIE);
      if (!m || !m[2]) return c;
      const token = await decode({ token: m[2], secret: secret! }).catch(() => null);
      return token?.remember ? c : c.replace(/;\s*(Expires|Max-Age)=[^;]*/gi, "");
    }),
  );

  const headers = new Headers(res.headers);
  headers.delete("set-cookie");
  rewritten.forEach((c) => headers.append("set-cookie", c));
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
