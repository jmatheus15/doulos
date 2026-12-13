import { connectDB } from "@/lib/db";
import { addDays, dayKey } from "@/lib/dates";
import { upcomingBirthdays } from "@/lib/services/leader-today";
import { listLeaderPrayers } from "@/lib/services/prayers";
import { groupLeader } from "@/lib/services/reading";
import { groupTrail } from "@/lib/services/trail";
import { meetingSchema, parse } from "@/lib/validation";
import { Attendance } from "@/models/Attendance";
import { Devotional } from "@/models/Devotional";
import { LessonProgress } from "@/models/LessonProgress";
import { User } from "@/models/User";
import type { GroupMeeting, MeetingAgenda } from "@/types";

/** Próximo encontro do grupo de quem pede (ADR 0026). Encontro que já passou some sozinho: null. */
export async function getGroupMeeting(userId: string): Promise<GroupMeeting | null> {
  const m = (await groupLeader(userId))?.meeting;
  return m?.date && m.time && m.place && m.date >= dayKey() ? { date: m.date, time: m.time, place: m.place } : null;
}

/** O líder marca o próximo encontro (substitui o anterior). */
export async function setGroupMeeting(leaderId: string, input: unknown): Promise<GroupMeeting> {
  const meeting = parse(meetingSchema, input);
  await connectDB();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $set: { meeting } });
  return meeting;
}

export async function clearGroupMeeting(leaderId: string): Promise<void> {
  await connectDB();
  await User.updateOne({ _id: leaderId, role: "leader" }, { $unset: { meeting: 1 } });
}

/** Quantos dias de reflexões destacadas e de lições concluídas entram na pauta (ADR 0045). */
export const AGENDA_HIGHLIGHT_DAYS = 30;
export const AGENDA_LESSON_DAYS = 7;

/**
 * Pauta do encontro, só para o líder (ADR 0045): o encontro anterior (registro e quem faltou), pedidos abertos
 * (os do grupo para orar juntos e os "só para o líder", que não são lidos no grupo), reflexões que ele destacou,
 * lições concluídas na semana e aniversários.
 */
export async function getMeetingAgenda(leaderId: string, today = dayKey()): Promise<MeetingAgenda> {
  await connectDB();
  const [leader, members] = await Promise.all([
    User.findById(leaderId).select("meeting").lean(),
    User.find({ leader: leaderId, role: "disciple" }).select("name createdAt").sort({ name: 1 }).lean(),
  ]);
  const ids = members.map((m) => m._id);
  const names = new Map(members.map((m) => [String(m._id), m.name]));
  const m = leader?.meeting;
  const meeting = m?.date && m.time && m.place && m.date >= today ? { date: m.date, time: m.time, place: m.place } : null;

  const [lastDoc, prayers, highlights, lessons, trail, birthdays] = await Promise.all([
    Attendance.findOne({ leader: leaderId, date: { $lt: meeting?.date ?? addDays(today, 1) } })
      .sort({ date: -1 })
      .lean(),
    listLeaderPrayers(leaderId),
    Devotional.find({ user: { $in: ids }, highlight: true, private: { $ne: true }, date: { $gte: addDays(today, -AGENDA_HIGHLIGHT_DAYS) } })
      .sort({ date: -1 })
      .lean(),
    LessonProgress.find({ user: { $in: ids }, completedAt: { $gte: new Date(Date.now() - AGENDA_LESSON_DAYS * 86_400_000) } }).lean(),
    groupTrail(leaderId),
    upcomingBirthdays(leaderId, today),
  ]);

  const present = new Set((lastDoc?.present ?? []).map(String));
  const last = lastDoc && {
    date: lastDoc.date,
    summary: lastDoc.summary ?? "",
    absent: members.filter((x) => dayKey(x.createdAt) <= lastDoc.date && !present.has(String(x._id))).map((x) => x.name),
  };

  const titles = new Map(trail.lessons.map((l) => [l.slug, l.title]));
  const bySlug = new Map<string, string[]>();
  for (const l of lessons) bySlug.set(l.lesson, [...(bySlug.get(l.lesson) ?? []), names.get(String(l.user)) ?? ""]);

  const open = prayers.filter((p) => !p.answered);
  return {
    meeting,
    last: last || null,
    groupPrayers: open.filter((p) => p.visibility === "group"),
    leaderPrayers: open.filter((p) => p.visibility === "leader"),
    highlights: highlights.map((d) => ({ id: String(d._id), name: names.get(String(d.user)) ?? "", date: d.date, passage: d.passage ?? "", reflection: d.reflection })),
    lessons: [...bySlug].map(([slug, who]) => ({ title: titles.get(slug) ?? "Lição removida da trilha", names: who.sort() })),
    birthdays,
  };
}
