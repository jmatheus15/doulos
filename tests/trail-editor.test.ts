/** Editor da trilha (ADR 0033): o líder adapta lições e cria novas só para o próprio grupo; ataques. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

vi.mock("web-push", () => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const editor = await import("@/app/api/leader/trail/route");
const create = await import("@/app/api/leader/trail/lessons/route");
const lesson = await import("@/app/api/leader/trail/lessons/[slug]/route");
const trailRoute = await import("@/app/api/trail/route");
const discipleLesson = await import("@/app/api/trail/lessons/[slug]/route");
const discipleRoute = await import("@/app/api/leader/disciples/[id]/route");
const { collectMyData } = await import("@/lib/services/export");
const { MAX_CUSTOM_LESSONS } = await import("@/lib/services/trail");
const { TrailLesson } = await import("@/models/TrailLesson");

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

const edit = { title: "Quem é Jesus para nós", passage: "João 1:1-18", text: ["Primeiro parágrafo.", "", "Segundo parágrafo."], question: "Quem Jesus é para o nosso grupo?" };
const fresh = { stage: "oracao", title: "Jejum e oração", passage: "Mateus 6:16-18", text: ["Jesus fala do jejum em segredo."], question: "Como você pode separar um tempo de jejum?" };

beforeEach(() => {
  session.user = null;
});

describe("editor da trilha", () => {
  it("adaptar uma lição original muda o texto só no grupo do líder; apagar volta ao original", async () => {
    const leader = await makeLeader();
    const other = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const bia = await makeDisciple(other.inviteCode);

    as(leader, "leader");
    const saved = await call(lesson.PUT, "PUT", edit, { slug: "quem-e-jesus" });
    expect(saved.status).toBe(200);
    expect(saved.json).toMatchObject({ slug: "quem-e-jesus", stage: "fundamentos", title: edit.title, text: ["Primeiro parágrafo.", "Segundo parágrafo."], edited: true, custom: false });

    as(ana, "disciple");
    expect((await call(discipleLesson.GET, "GET", undefined, { slug: "quem-e-jesus" })).json).toMatchObject({ title: edit.title, question: edit.question });
    as(bia, "disciple");
    expect((await call(discipleLesson.GET, "GET", undefined, { slug: "quem-e-jesus" })).json.title).toBe("Quem é Jesus");

    as(leader, "leader");
    expect((await call(lesson.DELETE, "DELETE", undefined, { slug: "quem-e-jesus" })).status).toBe(204);
    as(ana, "disciple");
    expect((await call(discipleLesson.GET, "GET", undefined, { slug: "quem-e-jesus" })).json.title).toBe("Quem é Jesus");
  });

  it("lição nova entra no fim da etapa, conta no total e o discípulo conclui; o líder vê a resposta", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    const made = await call(create.POST, "POST", fresh);
    expect(made.status).toBe(201);
    expect(made.json.slug).toMatch(/^jejum-e-oracao-[a-f0-9]{6}$/);
    const stages = (await call(editor.GET, "GET")).json.stages;
    expect(stages[1].lessons.at(-1)).toMatchObject({ slug: made.json.slug, custom: true });

    as(ana, "disciple");
    const trail = (await call(trailRoute.GET, "GET")).json;
    expect(trail.total).toBe(13);
    expect(trail.stages[1].lessons).toHaveLength(4);
    const done = await call(discipleLesson.PUT, "PUT", { answer: "Vou jejuar na quarta-feira." }, { slug: made.json.slug });
    expect(done.status).toBe(200);
    expect(done.json).toMatchObject({ stage: "Oração", next: expect.any(String) });

    as(leader, "leader");
    const { trail: progress } = (await call(discipleRoute.GET, "GET", undefined, { id: ana.id })).json;
    expect(progress).toMatchObject({ done: 1, total: 13 });
    expect(progress.answers[0]).toMatchObject({ title: "Jejum e oração", answer: "Vou jejuar na quarta-feira." });
  });

  it("editar e apagar a lição nova; a resposta continua no 'Baixar meus dados'", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(leader, "leader");
    const { slug } = (await call(create.POST, "POST", fresh)).json;
    expect((await call(lesson.PUT, "PUT", { ...edit, title: "Jejum" }, { slug })).json).toMatchObject({ title: "Jejum", custom: true, stage: "oracao" });

    as(ana, "disciple");
    await call(discipleLesson.PUT, "PUT", { answer: "Minha resposta sobre jejum." }, { slug });
    as(leader, "leader");
    expect((await call(lesson.DELETE, "DELETE", undefined, { slug })).status).toBe(204);
    expect((await call(lesson.DELETE, "DELETE", undefined, { slug })).status).toBe(404);

    as(ana, "disciple");
    expect((await call(discipleLesson.GET, "GET", undefined, { slug })).status).toBe(404);
    expect((await call(trailRoute.GET, "GET")).json.total).toBe(12);
    const data = await collectMyData(ana.id);
    expect(data.trail).toEqual([expect.objectContaining({ lesson: "Lição removida da trilha", answer: "Minha resposta sobre jejum." })]);
  });

  it(`no máximo ${MAX_CUSTOM_LESSONS} lições novas`, async () => {
    const leader = await makeLeader();
    await TrailLesson.insertMany(
      Array.from({ length: MAX_CUSTOM_LESSONS }, (_, i) => ({ leader: leader.id, slug: `l-${i}`, stage: "servico", custom: true, title: "x", text: ["x"], question: "x" })),
    );
    as(leader, "leader");
    const res = await call(create.POST, "POST", fresh);
    expect(res.status).toBe(422);
    expect(res.json.error.message).toContain(`${MAX_CUSTOM_LESSONS}`);
  });
});

describe("ataques ao editor da trilha", () => {
  it("sem login 401; discípulo 403", async () => {
    expect((await call(editor.GET, "GET")).status).toBe(401);
    expect((await call(create.POST, "POST", fresh)).status).toBe(401);
    expect((await call(lesson.PUT, "PUT", edit, { slug: "quem-e-jesus" })).status).toBe(401);
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    as(ana, "disciple");
    expect((await call(editor.GET, "GET")).status).toBe(403);
    expect((await call(create.POST, "POST", fresh)).status).toBe(403);
    expect((await call(lesson.PUT, "PUT", edit, { slug: "quem-e-jesus" })).status).toBe(403);
    expect((await call(lesson.DELETE, "DELETE", undefined, { slug: "quem-e-jesus" })).status).toBe(403);
  });

  it("lição nova de outro líder: 404 para editar e apagar, e ela continua intacta", async () => {
    const owner = await makeLeader();
    const intruder = await makeLeader();
    as(owner, "leader");
    const { slug } = (await call(create.POST, "POST", fresh)).json;
    as(intruder, "leader");
    expect((await call(lesson.PUT, "PUT", edit, { slug })).status).toBe(404);
    expect((await call(lesson.DELETE, "DELETE", undefined, { slug })).status).toBe(404);
    expect(await TrailLesson.findOne({ slug }).lean()).toMatchObject({ title: fresh.title });
    expect((await call(lesson.PUT, "PUT", edit, { slug: "nao-existe" })).status).toBe(404);
  });

  it("422: campos vazios, etapa inexistente, objeto no lugar de texto (injeção NoSQL), parágrafos demais", async () => {
    const leader = await makeLeader();
    as(leader, "leader");
    const bad = [
      { ...fresh, title: "" },
      { ...fresh, stage: "inventada" },
      { ...fresh, text: [] },
      { ...fresh, text: ["", "  "] },
      { ...fresh, question: { $ne: null } },
      { ...fresh, text: Array(9).fill("Parágrafo.") },
      { ...fresh, title: "x".repeat(81) },
    ];
    for (const body of bad) expect((await call(create.POST, "POST", body)).status).toBe(422);
    expect((await call(lesson.PUT, "PUT", { ...edit, text: "não é lista" }, { slug: "quem-e-jesus" })).status).toBe(422);
    expect(await TrailLesson.countDocuments({ leader: leader.id })).toBe(0);
  });

  it("o texto é guardado como texto: marcação não vira HTML (a página renderiza com React)", async () => {
    const leader = await makeLeader();
    as(leader, "leader");
    const res = await call(create.POST, "POST", { ...fresh, title: "<img src=x onerror=alert(1)>" });
    expect(res.json.title).toBe("<img src=x onerror=alert(1)>");
  });
});
