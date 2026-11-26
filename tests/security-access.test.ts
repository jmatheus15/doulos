/**
 * Proteção em camadas: proxy (antes de renderizar) + requireUser (pages e server actions).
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
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const { proxy } = await import("@/proxy");
const { requireUser } = await import("@/lib/session");
const { createPrayerAction, deletePrayerAction } = await import("@/actions/prayer");
const { saveDevotionalAction } = await import("@/actions/devotional");
const { createPrayer, listPrayers } = await import("@/lib/services/prayers");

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

  it("discípulo não entra na área do líder", async () => {
    expect(location(await request("/lider", { id: "1", role: "disciple" }))).toBe("http://localhost/discipulo");
  });

  it("líder com token válido passa", async () => {
    expect(location(await request("/lider", { id: "1", role: "leader" }))).toBeNull();
  });
});

describe("requireUser e server actions (camada do backend)", () => {
  beforeEach(() => {
    session.user = null;
  });

  it("sem sessão redireciona para /login", async () => {
    await expect(requireUser()).rejects.toThrow("REDIRECT:/login");
  });

  it("papel errado é redirecionado para a própria área", async () => {
    session.user = { id: "1", name: "A", email: "a@a.com", role: "disciple" };
    await expect(requireUser("leader")).rejects.toThrow("REDIRECT:/discipulo");
  });

  it("action chamada direto sem login não grava nada", async () => {
    const fd = new FormData();
    fd.set("text", "pedido anônimo");
    await expect(createPrayerAction(null, fd)).rejects.toThrow("REDIRECT:/login");
  });

  it("líder não consegue registrar devocional via action", async () => {
    const leader = await makeLeader();
    session.user = { id: leader.id, name: "L", email: leader.email, role: "leader" };
    const fd = new FormData();
    fd.set("done", "on");
    fd.set("reflection", "tentando burlar o papel");
    await expect(saveDevotionalAction(null, fd)).rejects.toThrow("REDIRECT:/lider");
  });

  it("action usa o id da sessão, não um id enviado no formulário", async () => {
    const { inviteCode } = await makeLeader();
    const vitima = await makeDisciple(inviteCode);
    const atacante = await makeDisciple(inviteCode);
    await createPrayer(vitima.id, { text: "Pedido da vítima" });
    const [p] = await listPrayers(vitima.id);

    session.user = { id: atacante.id, name: "X", email: atacante.email, role: "disciple" };
    const fd = new FormData();
    fd.set("id", p.id);
    fd.set("user", vitima.id);
    await deletePrayerAction(fd);
    expect(await listPrayers(vitima.id)).toHaveLength(1);
  });
});
