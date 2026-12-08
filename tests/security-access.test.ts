/**
 * Proteção em camadas: proxy (antes de renderizar) + requireUser (pages). A API está em api.test.ts.
 */
import { encode, type JWT } from "next-auth/jwt";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));

vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const { proxy } = await import("@/proxy");
const { requireUser } = await import("@/lib/session");
const { User } = await import("@/models/User");

async function request(path: string, token?: JWT, secret = "test-secret") {
  const headers = new Headers();
  if (token) headers.set("cookie", `next-auth.session-token=${await encode({ token, secret })}`);
  return proxy(new NextRequest(`http://localhost${path}`, { headers }));
}
const location = (res: Response) => res.headers.get("location");

describe("proxy (camada antes da renderização)", () => {
  it("visitante sem login é mandado para /login", async () => {
    expect(location(await request("/discipulo"))).toContain("/login");
    expect(location(await request("/lider/discipulos/123"))).toContain("/login");
  });

  it("JWT forjado com outro segredo é recusado", async () => {
    const res = await request("/lider", { id: "1", role: "leader" }, "segredo-do-atacante");
    expect(location(res)).toContain("/login");
  });

  it("cookie de sessão adulterado é recusado", async () => {
    const headers = new Headers({ cookie: "next-auth.session-token=eyJhbGciOiJub25lIn0.eyJyb2xlIjoibGVhZGVyIn0." });
    const res = await proxy(new NextRequest("http://localhost/lider", { headers }));
    expect(location(res)).toContain("/login");
  });

  it("minha conta também exige login", async () => {
    expect(location(await request("/conta"))).toContain("/login");
    expect(location(await request("/conta", { id: "1", role: "disciple" }))).toBeNull();
  });

  it("discípulo não entra na área do líder", async () => {
    expect(location(await request("/lider", { id: "1", role: "disciple" }))).toBe("http://localhost/discipulo");
  });

  it("líder com token válido passa", async () => {
    expect(location(await request("/lider", { id: "1", role: "leader" }))).toBeNull();
  });
});

describe("requireUser (camada do servidor nas páginas)", () => {
  beforeEach(() => {
    session.user = null;
  });

  it("sem sessão redireciona para /login", async () => {
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
  });

  it("papel errado é redirecionado para a própria área", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    session.user = { id: d.id, name: "A", email: d.email, role: "disciple" };
    await expect(requireUser("leader")).rejects.toThrow("REDIRECT:/discipulo");
  });
  it("conta apagada: o JWT ainda válido no cookie não abre mais nada", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    session.user = { id: d.id, name: "A", email: d.email, role: "disciple" };
    await User.deleteOne({ _id: d.id });
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
  });

  it("papel vem do banco, não do token", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    session.user = { id: d.id, name: "A", email: d.email, role: "leader" }; // token adulterado/antigo dizendo "líder"
    await expect(requireUser("leader")).rejects.toThrow("REDIRECT:/discipulo");
  });

  // Server Actions saíram (ADR 0006): os mesmos ataques na API estão em tests/api.test.ts
});
