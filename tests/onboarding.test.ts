/** Boas-vindas do primeiro acesso (ADR 0030): conta nova vê uma vez; marcar como visto é explícito. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const me = await import("@/app/api/me/route");

async function call(method: string, body?: unknown) {
  const init: RequestInit = { method };
  if (body !== undefined) init.headers = { "content-type": "application/json" };
  if (body !== undefined) init.body = JSON.stringify(body);
  const res = await ((method === "GET" ? me.GET : me.PATCH) as unknown as (r: Request, c: { params: Promise<never> }) => Promise<Response>)(
    new Request("http://localhost/api/me", init),
    { params: Promise.resolve({} as never) },
  );
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

beforeEach(() => {
  session.user = null;
});

describe("boas-vindas", () => {
  it("conta nova ainda não viu; depois de marcar, não aparece de novo", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode, "Ana");
    session.user = { id: ana.id, email: ana.email, name: "Ana", role: "disciple" };
    expect((await call("GET")).json.onboarded).toBe(false);
    expect((await call("PATCH", { onboarded: true })).json).toMatchObject({ onboarded: true, name: "Ana" });
    expect((await call("GET")).json.onboarded).toBe(true);
  });

  it("só aceita true (não dá para \"desver\" pela API) e exige login", async () => {
    expect((await call("PATCH", { onboarded: true })).status).toBe(401);
    const leader = await makeLeader();
    session.user = { id: leader.id, email: leader.email, name: "L", role: "leader" };
    expect((await call("PATCH", { onboarded: false })).status).toBe(422);
    expect((await call("PATCH", { onboarded: "sim" })).status).toBe(422);
  });
});
