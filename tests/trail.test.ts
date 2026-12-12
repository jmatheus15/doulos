/** Trilha de discipulado (ADR 0028): conteúdo, progresso, visão do líder, aviso e ataques. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

const push = vi.hoisted(() => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
vi.mock("web-push", () => push);
const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const trailRoute = await import("@/app/api/trail/route");
const lessonRoute = await import("@/app/api/trail/lessons/[slug]/route");
const discipleRoute = await import("@/app/api/leader/disciples/[id]/route");
const me = await import("@/app/api/me/route");
const { LESSONS, TRAIL } = await import("@/lib/trail");
const { subscribePush } = await import("@/lib/services/reminders");
const { LessonProgress } = await import("@/models/LessonProgress");

type H = (req: Request, ctx: { params: Promise<never> }) => Promise<Response>;
async function call(h: unknown, method: string, body?: unknown, params: object = {}) {
  const init: RequestInit = { method };
  if (body !== undefined) init.headers = { "content-type": "application/json" };
  if (body !== undefined) init.body = JSON.stringify(body);
  const res = await (h as H)(new Request("http://localhost/api/x", init), { params: Promise.resolve(params as never) });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}
const as = (u: { id: string; email: string }, role: SessionUser["role"]) => (session.user = { id: u.id, email: u.email, name: "x", role });
const answer = (slug: string, text = "Jesus é o meu Senhor e Salvador.") => call(lessonRoute.PUT, "PUT", { answer: text }, { slug });

beforeEach(() => {
  session.user = null;
  push.sendNotification.mockReset().mockResolvedValue({ statusCode: 201 });
});

describe("conteúdo", () => {
  it("4 etapas, 12 lições, slugs únicos e seguros para a URL, todas com passagem e pergunta", () => {
    expect(TRAIL).toHaveLength(4);
    expect(LESSONS).toHaveLength(12);
    expect(new Set(LESSONS.map((l) => l.slug)).size).toBe(12);
    for (const l of LESSONS) {
      expect(l.slug).toMatch(/^[a-z0-9-]+$/);
      expect(l.passage).toMatch(/\d+:\d+/);
      expect(l.question.length).toBeGreaterThan(10);
      expect(l.text.length).toBeGreaterThan(0);
    }
  });
});

describe("trilha do discípulo", () => {
  it("começa do zero sugerindo a primeira lição; concluir marca e avança a sugestão", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    const start = (await call(trailRoute.GET, "GET")).json;
    expect(start).toMatchObject({ done: 0, total: 12, next: "quem-e-jesus" });

    const done = await answer("quem-e-jesus");
    expect(done.status).toBe(200);
    expect(done.json).toMatchObject({ slug: "quem-e-jesus", stage: "Fundamentos", answer: "Jesus é o meu Senhor e Salvador.", next: "a-graca-que-salva" });
    expect(done.json.completedAt).not.toBeNull();

    const after = (await call(trailRoute.GET, "GET")).json;
    expect(after).toMatchObject({ done: 1, next: "a-graca-que-salva" });
    expect(after.stages[0]).toMatchObject({ id: "fundamentos", done: 1 });
    expect(after.stages[0].lessons[0].done).toBe(true);
  });

  it("sem trava de ordem: pode fazer uma lição adiante; a sugestão continua sendo a primeira pendente", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    await answer("fazer-discipulos");
    expect((await call(trailRoute.GET, "GET")).json).toMatchObject({ done: 1, next: "quem-e-jesus" });
  });

  it("responder de novo edita a resposta e mantém a data de conclusão", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    const first = (await answer("o-pai-nosso", "Perdoar é a parte difícil.")).json;
    const second = (await answer("o-pai-nosso", "Perdoar é a parte mais difícil para mim.")).json;
    expect(second.answer).toBe("Perdoar é a parte mais difícil para mim.");
    expect(second.completedAt).toBe(first.completedAt);
    expect(await LessonProgress.countDocuments({ user: ana.id })).toBe(1);
  });

  it("a lição traz o texto e a pergunta; a última não tem próxima", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    const l = (await call(lessonRoute.GET, "GET", undefined, { slug: "fazer-discipulos" })).json;
    expect(l).toMatchObject({ title: "Fazer discípulos", passage: "Mateus 28:18-20", answer: "", completedAt: null, next: null });
    expect(l.text.length).toBeGreaterThan(0);
  });
});

describe("líder", () => {
  it("vê o progresso, a etapa atual e as respostas no detalhe do discípulo", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    for (const l of TRAIL[0].lessons) await answer(l.slug, `Resposta de ${l.title}`);
    as(leader, "leader");
    const { trail } = (await call(discipleRoute.GET, "GET", undefined, { id: ana.id })).json;
    expect(trail).toMatchObject({ done: 3, total: 12, current: "Oração" });
    expect(trail.answers.map((a: { answer: string }) => a.answer)).toEqual(expect.arrayContaining(["Resposta de Quem é Jesus"]));
  });

  it("recebe um aviso na primeira conclusão de cada lição, não na edição", async () => {
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "chave-publica-de-teste";
    process.env.VAPID_PRIVATE_KEY = "chave-privada-de-teste";
    process.env.VAPID_SUBJECT = "https://doulos-sigma.vercel.app";
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode, "Ana Clara");
    await subscribePush(leader.id, {
      endpoint: "https://fcm.googleapis.com/fcm/send/lider",
      keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" },
    });
    as(ana, "disciple");
    await answer("quem-e-jesus");
    await answer("quem-e-jesus", "Resposta editada depois.");
    expect(push.sendNotification).toHaveBeenCalledTimes(1);
    expect(JSON.parse(push.sendNotification.mock.calls[0][1])).toEqual({
      title: 'Ana Clara concluiu a lição "Quem é Jesus"',
      body: "Toque para ver a resposta.",
      url: `/lider/discipulos/${ana.id}`,
    });
  });

  it("apagar a conta apaga o progresso", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    await answer("quem-e-jesus");
    await call(me.DELETE, "DELETE", { password: "senha1234" });
    expect(await LessonProgress.countDocuments({ user: ana.id })).toBe(0);
  });
});

describe("ataques", () => {
  it("sem login 401; líder nas rotas do discípulo 403", async () => {
    expect((await call(trailRoute.GET, "GET")).status).toBe(401);
    expect((await answer("quem-e-jesus")).status).toBe(401);
    const leader = await makeLeader();
    as(leader, "leader");
    expect((await call(trailRoute.GET, "GET")).status).toBe(403);
    expect((await answer("quem-e-jesus")).status).toBe(403);
  });

  it("lição inexistente ou com caminho malicioso: 404 e nada é gravado", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    for (const slug of ["nao-existe", "../admin", "$where"]) {
      expect((await call(lessonRoute.GET, "GET", undefined, { slug })).status).toBe(404);
      expect((await answer(slug)).status).toBe(404);
    }
    expect(await LessonProgress.countDocuments({})).toBe(0);
  });

  it("resposta vazia, longa demais ou objeto é 422", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    expect((await answer("quem-e-jesus", "  ")).status).toBe(422);
    expect((await answer("quem-e-jesus", "x".repeat(2001))).status).toBe(422);
    expect((await call(lessonRoute.PUT, "PUT", { answer: { $ne: null } }, { slug: "quem-e-jesus" })).status).toBe(422);
  });

  it("o progresso de um discípulo não aparece para outro", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const bruno = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    await answer("quem-e-jesus", "Resposta só da Ana.");
    as(bruno, "disciple");
    const l = (await call(lessonRoute.GET, "GET", undefined, { slug: "quem-e-jesus" })).json;
    expect(l.answer).toBe("");
    expect((await call(trailRoute.GET, "GET")).json.done).toBe(0);
  });
});
