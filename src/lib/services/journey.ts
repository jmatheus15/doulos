import { isValidObjectId } from "mongoose";
import { connectDB } from "@/lib/db";
import { dayKey } from "@/lib/dates";
import { NotFoundError } from "@/lib/errors";
import { JOURNEY_STEPS, journeyLabel } from "@/lib/journey";
import { notify } from "@/lib/services/notify";
import { groupTrail } from "@/lib/services/trail";
import { journeySchema, parse } from "@/lib/validation";
import { Devotional } from "@/models/Devotional";
import { LessonProgress } from "@/models/LessonProgress";
import { Prayer } from "@/models/Prayer";
import { User } from "@/models/User";
import { Visit } from "@/models/Visit";
import type { TimelineItem } from "@/types";

export const TIMELINE_LIMIT = 60;

const order = (step: string) => JOURNEY_STEPS.findIndex((s) => s.id === step);

/** O líder marca (ou tira, com data "") uma etapa da jornada de um discípulo do grupo (ADR 0044). */
export async function setJourneyStep(leaderId: string, discipleId: unknown, input: unknown): Promise<{ step: string; date: string }[]> {
  const { step, date } = parse(journeySchema, input);
  if (!isValidObjectId(discipleId)) throw new NotFoundError("Discípulo não encontrado");
  await connectDB();
  const disciple = await User.findOne({ _id: discipleId, leader: leaderId, role: "disciple" }).select("journey").lean();
  if (!disciple) throw new NotFoundError("Discípulo não encontrado");
  const isNew = !(disciple.journey ?? []).some((j) => j.step === step);
  const journey = (disciple.journey ?? []).filter((j) => j.step !== step).map((j) => ({ step: j.step, date: j.date }));
  if (date) journey.push({ step, date });
  journey.sort((a, b) => order(a.step) - order(b.step));
  await User.updateOne({ _id: discipleId }, { $set: { journey } });
  // Etapa nova: o discípulo fica sabendo (ADR 0054). Corrigir a data não avisa de novo
  if (date && isNew) await notify([String(discipleId)], { title: "Uma nova etapa na sua jornada", body: `${journeyLabel(step)}. Que alegria caminhar com você!`, url: "/discipulo/trilha" });
  return journey;
}

/**
 * Linha do tempo da caminhada (ADR 0044): entrada no app, primeiro devocional, etapas da jornada,
 * lições concluídas, visitas do líder (ADR 0050) e pedidos respondidos. Quem chama já conferiu que o discípulo é do grupo.
 */
export async function getTimeline(leaderId: string, discipleId: string): Promise<TimelineItem[]> {
  await connectDB();
  const [user, first, lessons, answered, trail, visits] = await Promise.all([
    User.findById(discipleId).select("createdAt journey").lean(),
    Devotional.findOne({ user: discipleId }).sort({ date: 1 }).select("date").lean(),
    LessonProgress.find({ user: discipleId }).select("lesson completedAt").lean(),
    Prayer.find({ user: discipleId, answered: true, answeredAt: { $exists: true } }).select("text answeredAt").lean(),
    groupTrail(leaderId),
    Visit.find({ leader: leaderId, disciple: discipleId, date: { $lte: dayKey() } }).select("date").lean(),
  ]);
  const titles = new Map(trail.lessons.map((l) => [l.slug, l.title]));
  const items: TimelineItem[] = [
    ...(user?.createdAt ? [{ date: dayKey(user.createdAt), kind: "joined" as const, text: "Entrou no Doulos" }] : []),
    ...(first ? [{ date: first.date, kind: "first_devotional" as const, text: "Primeiro devocional" }] : []),
    ...(user?.journey ?? []).map((j) => ({ date: j.date, kind: "journey" as const, text: journeyLabel(j.step) })),
    ...lessons.map((l) => ({ date: dayKey(l.completedAt), kind: "lesson" as const, text: `Concluiu a lição “${titles.get(l.lesson) ?? "removida da trilha"}”` })),
    ...visits.map((v) => ({ date: v.date, kind: "visit" as const, text: "Recebeu sua visita" })),
    ...answered.map((p) => ({ date: dayKey(p.answeredAt!), kind: "prayer_answered" as const, text: `Deus respondeu: “${p.text.length > 80 ? `${p.text.slice(0, 79)}…` : p.text}”` })),
  ];
  return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, TIMELINE_LIMIT);
}
