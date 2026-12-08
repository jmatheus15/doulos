import { connectDB } from "@/lib/db";
import { addDays, dayKey, diffDays } from "@/lib/dates";
import { Devotional } from "@/models/Devotional";
import { Prayer } from "@/models/Prayer";
import { User } from "@/models/User";
import type { WeeklySummary } from "@/types";

/** A partir de quantos dias sem devocional o discípulo aparece em "Precisam de atenção". */
export const MISSING_AFTER_DAYS = 3;

/**
 * Resumo dos últimos 7 dias do grupo (ADR 0025): devocionais por dia, comparação com a semana anterior,
 * dias feitos por discípulo, quem sumiu e pedidos de oração. Só conta discípulos deste líder.
 */
export async function getWeeklySummary(leaderId: string, today = dayKey()): Promise<WeeklySummary> {
  await connectDB();
  const members = await User.find({ leader: leaderId, role: "disciple" }).select("name").sort({ name: 1 }).lean();
  const ids = members.map((m) => m._id);
  const weekStart = addDays(today, -6);
  const prevStart = addDays(today, -13);

  const [recent, lastDates, opened, answered] = await Promise.all([
    Devotional.find({ user: { $in: ids }, date: { $gte: prevStart, $lte: today } }).select("user date").lean(),
    Devotional.aggregate<{ _id: unknown; last: string }>([{ $match: { user: { $in: ids } } }, { $group: { _id: "$user", last: { $max: "$date" } } }]),
    Prayer.countDocuments({ user: { $in: ids }, createdAt: { $gte: new Date(`${weekStart}T03:00:00Z`) } }), // 00h de Brasília
    Prayer.countDocuments({ user: { $in: ids }, answered: true, answeredAt: { $gte: new Date(`${weekStart}T03:00:00Z`) } }),
  ]);

  const days = Array.from({ length: 7 }, (_, i) => ({ date: addDays(weekStart, i), done: 0 }));
  const byUser = new Map(members.map((m) => [String(m._id), { thisWeek: 0, lastWeek: 0 }]));
  for (const d of recent) {
    const counts = byUser.get(String(d.user))!;
    if (d.date >= weekStart) {
      counts.thisWeek++;
      days[diffDays(weekStart, d.date)].done++;
    } else counts.lastWeek++;
  }
  const last = new Map(lastDates.map((l) => [String(l._id), l.last]));

  const ranking = members
    .map((m) => ({ id: String(m._id), name: m.name, ...byUser.get(String(m._id))! }))
    .sort((a, b) => b.thisWeek - a.thisWeek || a.name.localeCompare(b.name));

  const missing = members
    .map((m) => {
      const lastDate = last.get(String(m._id)) ?? null;
      return { id: String(m._id), name: m.name, lastDate, days: lastDate ? diffDays(lastDate, today) : null };
    })
    .filter((m) => m.days === null || m.days >= MISSING_AFTER_DAYS)
    // quem nunca fez e quem está há mais tempo sem fazer vêm primeiro
    .sort((a, b) => (b.days ?? Infinity) - (a.days ?? Infinity) || a.name.localeCompare(b.name));

  return {
    disciples: members.length,
    days,
    thisWeek: ranking.reduce((n, r) => n + r.thisWeek, 0),
    lastWeek: ranking.reduce((n, r) => n + r.lastWeek, 0),
    ranking,
    missing,
    prayers: { opened, answered },
  };
}
