import { connectDB } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { notify } from "@/lib/services/notify";
import { LESSONS, TRAIL, findLesson } from "@/lib/trail";
import { lessonAnswerSchema, parse } from "@/lib/validation";
import { LessonProgress } from "@/models/LessonProgress";
import { User } from "@/models/User";
import type { LessonDTO, TrailDTO, TrailProgress } from "@/types";

type Progress = { lesson: string; answer: string; completedAt: Date };

async function progressOf(userId: string) {
  await connectDB();
  const list = await LessonProgress.find({ user: userId }).select("lesson answer completedAt").lean<Progress[]>();
  return new Map(list.map((p) => [p.lesson, p]));
}

const firstPending = (done: Map<string, Progress>) => LESSONS.find((l) => !done.has(l.slug)) ?? null;

/** A trilha com o que o discípulo já concluiu e a próxima lição sugerida (sem trava de ordem). */
export async function getTrail(userId: string): Promise<TrailDTO> {
  const done = await progressOf(userId);
  return {
    stages: TRAIL.map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      done: s.lessons.filter((l) => done.has(l.slug)).length,
      lessons: s.lessons.map((l) => ({ slug: l.slug, title: l.title, passage: l.passage, done: done.has(l.slug) })),
    })),
    done: LESSONS.filter((l) => done.has(l.slug)).length,
    total: LESSONS.length,
    next: firstPending(done)?.slug ?? null,
  };
}

/** Uma lição com a resposta do discípulo. Slug desconhecido: null (a página responde 404). */
export async function getLesson(userId: string, slug: string): Promise<LessonDTO | null> {
  const lesson = findLesson(slug);
  if (!lesson) return null;
  await connectDB();
  const mine = await LessonProgress.findOne({ user: userId, lesson: slug }).lean<Progress>();
  const i = LESSONS.indexOf(LESSONS.find((l) => l.slug === slug)!);
  return {
    slug,
    title: lesson.title,
    passage: lesson.passage,
    text: lesson.text,
    question: lesson.question,
    stage: lesson.stage.title,
    answer: mine?.answer ?? "",
    completedAt: mine?.completedAt.toISOString() ?? null,
    next: LESSONS[i + 1]?.slug ?? null,
  };
}

/** Conclui (ou edita a resposta de) uma lição. Na primeira vez, avisa o líder (ADR 0027). */
export async function completeLesson(userId: string, slug: string, input: unknown): Promise<LessonDTO> {
  const lesson = findLesson(slug);
  if (!lesson) throw new NotFoundError("Lição não encontrada");
  const { answer } = parse(lessonAnswerSchema, input);
  await connectDB();
  const res = await LessonProgress.updateOne(
    { user: userId, lesson: slug },
    { $set: { answer }, $setOnInsert: { completedAt: new Date() } },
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
export async function getTrailProgress(discipleId: string): Promise<TrailProgress> {
  const done = await progressOf(discipleId);
  const answers = LESSONS.filter((l) => done.has(l.slug))
    .map((l) => {
      const p = done.get(l.slug)!;
      return { slug: l.slug, title: l.title, stage: l.stage.title, answer: p.answer, completedAt: p.completedAt.toISOString() };
    })
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  return { done: answers.length, total: LESSONS.length, current: firstPending(done)?.stage.title ?? null, answers };
}
