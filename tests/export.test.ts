/** Exportar meus dados (ADR 0030): só os dados de quem pede, em texto ou JSON, sem cache. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const exportRoute = await import("@/app/api/me/export/route");
const { replyToDevotional, saveTodayDevotional } = await import("@/lib/services/devotionals");
const { createPrayer } = await import("@/lib/services/prayers");
const { completeLesson } = await import("@/lib/services/trail");
const { addNote } = await import("@/lib/services/notes");

async function download(query = "") {
  const res = await (exportRoute.GET as unknown as (r: Request, c: { params: Promise<never> }) => Promise<Response>)(
    new Request(`http://localhost/api/me/export${query}`),
    { params: Promise.resolve({} as never) },
  );
  return { status: res.status, headers: res.headers, text: await res.text() };
}
const as = (u: { id: string; email: string }, role: SessionUser["role"]) => (session.user = { id: u.id, email: u.email, name: "x", role });

beforeEach(() => {
  session.user = null;
});

async function anaWithData() {
  const leader = await makeLeader("Pr. Marcos");
  const ana = await makeDisciple(leader.inviteCode, "Ana Clara");
  const bruno = await makeDisciple(leader.inviteCode, "Bruno");
  const dev = await saveTodayDevotional(ana.id, { ...validDevotional, private: false });
  await replyToDevotional(leader.id, dev.id, { reply: "Que bom ver você crescendo!" });
  await createPrayer(ana.id, { text: "Pela saúde da minha avó", visibility: "group" });
  await completeLesson(ana.id, "quem-e-jesus", { answer: "Meu Salvador e amigo." });
  await saveTodayDevotional(bruno.id, { ...validDevotional, reflection: "Reflexão que é só do Bruno, não da Ana." });
  return { leader, ana, bruno };
}

describe("exportar meus dados", () => {
  it("texto: diário com a resposta do líder, pedidos e trilha, como arquivo para baixar e sem cache", async () => {
    const { ana } = await anaWithData();
    as(ana, "disciple");
    const r = await download();
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(r.headers.get("content-disposition")).toMatch(/^attachment; filename="doulos-meus-dados-\d{4}-\d{2}-\d{2}\.txt"$/);
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(r.text).toContain("# Meus dados no Doulos");
    expect(r.text).toContain("- Nome: Ana Clara");
    expect(r.text).toContain(validDevotional.reflection);
    expect(r.text).toContain("**Resposta do líder:** Que bom ver você crescendo!");
    expect(r.text).toContain("Pela saúde da minha avó (todo o grupo)");
    expect(r.text).toContain("### Quem é Jesus (Fundamentos)");
    expect(r.text).toContain("Meu Salvador e amigo.");
    expect(r.text).not.toContain("só do Bruno"); // nada de outra pessoa
  });

  it("JSON: os mesmos dados estruturados (portabilidade)", async () => {
    const { ana } = await anaWithData();
    as(ana, "disciple");
    const r = await download("?format=json");
    expect(r.headers.get("content-type")).toBe("application/json; charset=utf-8");
    const data = JSON.parse(r.text);
    expect(data.account).toMatchObject({ name: "Ana Clara", role: "disciple" });
    expect(data.devotionals).toHaveLength(1);
    expect(data.devotionals[0]).toMatchObject({ leaderReply: "Que bom ver você crescendo!", private: false });
    expect(data.prayers[0]).toMatchObject({ text: "Pela saúde da minha avó", visibility: "group", answered: false });
    expect(data.trail[0]).toMatchObject({ lesson: "Quem é Jesus", answer: "Meu Salvador e amigo." });
    expect(data.notes).toEqual([]);
    expect(JSON.stringify(data)).not.toMatch(/password|resetToken|sessionVersion/);
  });

  it("o líder leva as anotações que escreveu, com o nome do discípulo", async () => {
    const { leader, ana } = await anaWithData();
    await addNote(leader.id, ana.id, { text: "Conversamos sobre o trabalho." });
    as(leader, "leader");
    const r = await download();
    expect(r.text).toContain("## Minhas anotações sobre o grupo (1)");
    expect(r.text).toMatch(/### Ana Clara, .*\n\nConversamos sobre o trabalho\./);
  });

  it("sem login 401", async () => {
    expect((await download()).status).toBe(401);
  });
});
