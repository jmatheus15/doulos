import { randomBytes } from "node:crypto";
import { connectDB } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { notify } from "@/lib/services/notify";
import { TRAIL, findLesson } from "@/lib/trail";
import { lessonAnswerSchema, newTrailLessonSchema, parse, trailLessonSchema } from "@/lib/validation";
import { LessonProgress } from "@/models/LessonProgress";
import { TrailLesson } from "@/models/TrailLesson";
import { User } from "@/models/User";
import type { LessonDTO, TrailDTO, TrailEditorDTO, TrailProgress } from "@/types";

type Progress = { lesson: string; answer: string; completedAt: Date };
type GroupLesson = TrailEditorDTO["stages"][number]["lessons"][number] & { stage: { id: string; title: string } };

/** Quantas lições novas um líder pode criar (além das 12 originais). */
export const MAX_CUSTOM_LESSONS = 30;

/** O líder do grupo de quem pede: o próprio líder ou o líder do discípulo. null sem grupo. */
async function leaderOf(userId: string) {
  const u = await User.findById(userId).select("role leader").lean();
  return u?.role === "leader" ? String(u._id) : u?.leader ? String(u.leader) : null;
}

/**
 * A trilha do grupo (ADR 0033): as lições originais, com o texto que o líder adaptou, e as lições novas dele
 * no fim de cada etapa. Sem grupo, a trilha original.
 */
export async function groupTrail(leaderId: string | null) {
  await connectDB();
  const own = leaderId ? await TrailLesson.find({ leader: leaderId }).sort({ createdAt: 1 }).lean() : [];
  const edits = new Map(own.filter((l) => !l.custom).map((l) => [l.slug, l]));
  const pick = (l: { slug: string; title: string; passage?: string | null; text: string[]; question: string }) => ({
    slug: l.slug,
    title: l.title,
    passage: l.passage ?? "",
    text: [...l.text],
    question: l.question,
  });
  const stages = TRAIL.map((s) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    lessons: [
      ...s.lessons.map((l) => ({ ...pick(edits.get(l.slug) ?? l), custom: false, edited: edits.has(l.slug) })),
      ...own.filter((l) => l.custom && l.stage === s.id).map((l) => ({ ...pick(l), custom: true, edited: false })),
    ],
  }));
  const lessons: GroupLesson[] = stages.flatMap((s) => s.lessons.map((l) => ({ ...l, stage: { id: s.id, title: s.title } })));
  return { stages, lessons };
}

async function trailOf(userId: string) {
  await connectDB();
  return groupTrail(await leaderOf(userId));
}

async function progressOf(userId: string) {
  await connectDB();
  const list = await LessonProgress.find({ user: userId }).select("lesson answer completedAt").lean<Progress[]>();
  return new Map(list.map((p) => [p.lesson, p]));
}

const firstPending = (lessons: GroupLesson[], done: Map<string, Progress>) => lessons.find((l) => !done.has(l.slug)) ?? null;

/** A trilha com o que o discípulo já concluiu e a próxima lição sugerida (sem trava de ordem). */
export async function getTrail(userId: string): Promise<TrailDTO> {
  const [{ stages, lessons }, done] = await Promise.all([trailOf(userId), progressOf(userId)]);
  return {
    stages: stages.map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      done: s.lessons.filter((l) => done.has(l.slug)).length,
      lessons: s.lessons.map((l) => ({ slug: l.slug, title: l.title, passage: l.passage, done: done.has(l.slug) })),
    })),
    done: lessons.filter((l) => done.has(l.slug)).length,
    total: lessons.length,
    next: firstPending(lessons, done)?.slug ?? null,
  };
}

/** Uma lição da trilha do grupo com a resposta do discípulo. Slug desconhecido: null (a página responde 404). */
export async function getLesson(userId: string, slug: string): Promise<LessonDTO | null> {
  const { lessons } = await trailOf(userId);
  const i = lessons.findIndex((l) => l.slug === slug);
  if (i < 0) return null;
  const lesson = lessons[i];
  const mine = await LessonProgress.findOne({ user: userId, lesson: slug }).lean<Progress>();
  return {
    slug,
    title: lesson.title,
    passage: lesson.passage,
    text: lesson.text,
    question: lesson.question,
    stage: lesson.stage.title,
    answer: mine?.answer ?? "",
    completedAt: mine?.completedAt.toISOString() ?? null,
    next: lessons[i + 1]?.slug ?? null,
  };
}

/** Conclui (ou edita a resposta de) uma lição. Na primeira vez, avisa o líder (ADR 0027). */
export async function completeLesson(userId: string, slug: string, input: unknown): Promise<LessonDTO> {
  const lesson = (await trailOf(userId)).lessons.find((l) => l.slug === slug);
  if (!lesson) throw new NotFoundError("Lição não encontrada");
  const { answer } = parse(lessonAnswerSchema, input);
  const res = await LessonProgress.updateOne(
    { user: userId, lesson: slug },
    { $set: { answer, leaderSeen: false }, $setOnInsert: { completedAt: new Date() } }, // resposta nova ou editada volta para a caixa do líder (ADR 0041)
    { upsert: true },
  );
  if (res.upsertedCount === 1) {
    const me = await User.findById(userId).select("name leader").lean();
    if (me?.leader) {
      await notify([me.leader], { title: `${me.name} concluiu a lição "${lesson.title}"`, body: "Toque para ver a resposta.", url: `/lider/discipulos/${userId}` });
    }
  }
  return (await getLesson(userId, slug))!;
}

/** Visão do líder (quem chama já conferiu que o discípulo é do grupo): progresso e respostas, das mais recentes. */
export async function getTrailProgress(leaderId: string, discipleId: string): Promise<TrailProgress> {
  const [{ lessons }, done] = await Promise.all([groupTrail(leaderId), progressOf(discipleId)]);
  const answers = lessons
    .filter((l) => done.has(l.slug))
    .map((l) => {
      const p = done.get(l.slug)!;
      return { slug: l.slug, title: l.title, stage: l.stage.title, answer: p.answer, completedAt: p.completedAt.toISOString() };
    })
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  return { done: answers.length, total: lessons.length, current: firstPending(lessons, done)?.stage.title ?? null, answers };
}

// ---------- Editor do líder (ADR 0033) ----------

/** A trilha do grupo completa, para o líder adaptar. */
export async function getTrailEditor(leaderId: string): Promise<TrailEditorDTO> {
  return { stages: (await groupTrail(leaderId)).stages };
}

async function editedLesson(leaderId: string, slug: string) {
  const lesson = (await groupTrail(leaderId)).lessons.find((l) => l.slug === slug)!;
  const { stage, ...rest } = lesson;
  return { ...rest, stage: stage.id };
}

/** Adapta uma lição original (só no grupo deste líder) ou edita uma lição nova dele. */
export async function saveTrailLesson(leaderId: string, slug: string, input: unknown) {
  const original = findLesson(slug);
  await connectDB();
  if (!original && !(await TrailLesson.exists({ leader: leaderId, slug, custom: true }))) throw new NotFoundError("Lição não encontrada");
  const data = parse(trailLessonSchema, input);
  await TrailLesson.updateOne(
    { leader: leaderId, slug },
    original ? { $set: data, $setOnInsert: { stage: original.stage.id, custom: false } } : { $set: data },
    { upsert: !!original },
  );
  return editedLesson(leaderId, slug);
}

const slugify = (title: string) =>
  title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "licao";

/** Cria uma lição nova no fim da etapa escolhida. O slug leva um sufixo aleatório: nunca colide com outra lição. */
export async function createTrailLesson(leaderId: string, input: unknown) {
  const data = parse(newTrailLessonSchema, input);
  await connectDB();
  if ((await TrailLesson.countDocuments({ leader: leaderId, custom: true })) >= MAX_CUSTOM_LESSONS) {
    throw new ValidationError(`Sua trilha já tem ${MAX_CUSTOM_LESSONS} lições novas`);
  }
  const slug = `${slugify(data.title)}-${randomBytes(3).toString("hex")}`;
  await TrailLesson.create({ ...data, leader: leaderId, slug, custom: true });
  return editedLesson(leaderId, slug);
}

/**
 * Lição original: volta ao texto original. Lição nova: sai da trilha. As respostas dos discípulos continuam
 * guardadas (e no "Baixar meus dados").
 */
export async function deleteTrailLesson(leaderId: string, slug: string): Promise<void> {
  await connectDB();
  const { deletedCount } = await TrailLesson.deleteOne({ leader: leaderId, slug });
  if (!deletedCount && !findLesson(slug)) throw new NotFoundError("Lição não encontrada");
}
