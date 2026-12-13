import { connectDB } from "@/lib/db";
import { addDays, dayKey } from "@/lib/dates";
import { ValidationError } from "@/lib/errors";
import { monthSchema, parse } from "@/lib/validation";
import { Attendance } from "@/models/Attendance";
import { Devotional } from "@/models/Devotional";
import { LessonProgress } from "@/models/LessonProgress";
import { Prayer } from "@/models/Prayer";
import { User } from "@/models/User";
import type { GroupTrend, MonthlyReport } from "@/types";

const nextMonth = (m: string) => addDays(`${m}-28`, 7).slice(0, 7); // dia 28 + 7 sempre cai no mês seguinte
const prevMonth = (m: string) => addDays(`${m}-01`, -1).slice(0, 7);
const brt = (day: string) => new Date(`${day}T03:00:00Z`); // 00h de Brasília

export const monthLabel = (m: string) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

/**
 * Relatório do mês do grupo (ADR 0034): por discípulo, dias com devocional, presença nos encontros, pedidos
 * feitos e respondidos e lições concluídas. Conta quem está no grupo hoje. Sem `month`, o mês atual.
 */
export async function getMonthlyReport(leaderId: string, month?: unknown, today = dayKey()): Promise<MonthlyReport> {
  const current = today.slice(0, 7);
  const m = month === undefined ? current : parse(monthSchema, { month }).month;
  if (m > current) throw new ValidationError("Escolha um mês até o atual");
  const first = `${m}-01`;
  const last = m === current ? today : addDays(`${nextMonth(m)}-01`, -1);
  const from = brt(first);
  const to = brt(addDays(last, 1));

  await connectDB();
  const [leader, members] = await Promise.all([
    User.findById(leaderId).select("createdAt").lean(),
    User.find({ leader: leaderId, role: "disciple" }).select("name").sort({ name: 1 }).lean(),
  ]);
  const ids = members.map((u) => u._id);
  const [devotionals, meetings, opened, answered, lessons] = await Promise.all([
    Devotional.find({ user: { $in: ids }, date: { $gte: first, $lte: last } }).select("user").lean(),
    Attendance.find({ leader: leaderId, date: { $gte: first, $lte: last } }).select("present").lean(),
    Prayer.find({ user: { $in: ids }, createdAt: { $gte: from, $lt: to } }).select("user").lean(),
    Prayer.find({ user: { $in: ids }, answered: true, answeredAt: { $gte: from, $lt: to } }).select("user").lean(),
    LessonProgress.find({ user: { $in: ids }, completedAt: { $gte: from, $lt: to } }).select("user").lean(),
  ]);

  const tally = (list: { user: unknown }[]) => {
    const n = new Map<string, number>();
    for (const d of list) n.set(String(d.user), (n.get(String(d.user)) ?? 0) + 1);
    return n;
  };
  const dev = tally(devotionals);
  const att = tally(meetings.flatMap((a) => a.present.map((user) => ({ user }))));
  const op = tally(opened);
  const ans = tally(answered);
  const les = tally(lessons);

  const disciples = members.map((u) => {
    const id = String(u._id);
    return { id, name: u.name, devotionals: dev.get(id) ?? 0, attended: att.get(id) ?? 0, prayersOpened: op.get(id) ?? 0, prayersAnswered: ans.get(id) ?? 0, lessons: les.get(id) ?? 0 };
  });
  const sum = (k: keyof (typeof disciples)[number]) => disciples.reduce((n, d) => n + (d[k] as number), 0);
  const createdMonth = leader?.createdAt ? dayKey(leader.createdAt).slice(0, 7) : m;

  return {
    month: m,
    label: monthLabel(m),
    days: Number(last.slice(8)),
    meetings: meetings.length,
    totals: { devotionals: sum("devotionals"), attended: sum("attended"), prayersOpened: sum("prayersOpened"), prayersAnswered: sum("prayersAnswered"), lessons: sum("lessons") },
    disciples,
    prev: m > createdMonth ? prevMonth(m) : null,
    next: m < current ? nextMonth(m) : null,
  };
}

// Campo de planilha: entre aspas se precisar e sem virar fórmula no Excel (=, +, -, @ no início: injeção de CSV)
const cell = (v: string | number) => {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** O relatório como planilha (CSV com ";" e BOM: o Excel em português abre com acentos e colunas certas). */
export function reportCsv(r: MonthlyReport): string {
  const head = ["Discípulo", `Dias com devocional (de ${r.days})`, `Presença (de ${r.meetings} ${r.meetings === 1 ? "encontro" : "encontros"})`, "Pedidos feitos", "Pedidos respondidos", "Lições concluídas"];
  const rows = r.disciples.map((d) => [d.name, d.devotionals, d.attended, d.prayersOpened, d.prayersAnswered, d.lessons]);
  const total = ["Total do grupo", r.totals.devotionals, r.totals.attended, r.totals.prayersOpened, r.totals.prayersAnswered, r.totals.lessons];
  return "﻿" + [head, ...rows, total].map((row) => row.map(cell).join(";")).join("\r\n") + "\r\n";
}

export const TREND_WEEKS = 12;

/**
 * Tendência do grupo nas últimas 12 semanas (ADR 0047): constância (dias com devocional ÷ dias possíveis)
 * e presença nos encontros da semana. Como o relatório do mês, conta só quem está no grupo hoje.
 */
export async function getGroupTrend(leaderId: string, today = dayKey(), weeks = TREND_WEEKS): Promise<GroupTrend> {
  await connectDB();
  const ids = await User.find({ leader: leaderId, role: "disciple" }).distinct("_id");
  const first = addDays(today, -weeks * 7 + 1);
  const [devs, meetings] = await Promise.all([
    Devotional.find({ user: { $in: ids }, date: { $gte: first, $lte: today } }).select("date").lean(),
    Attendance.find({ leader: leaderId, date: { $gte: first, $lte: today } }).select("date present").lean(),
  ]);
  const members = new Set(ids.map(String));
  return {
    weeks: Array.from({ length: weeks }, (_, i) => {
      const start = addDays(first, i * 7);
      const end = addDays(start, 6);
      const inWeek = (d: string) => d >= start && d <= end;
      const done = devs.filter((d) => inWeek(d.date)).length;
      const held = meetings.filter((m) => inWeek(m.date));
      const attended = held.reduce((n, m) => n + m.present.filter((p) => members.has(String(p))).length, 0);
      return {
        start,
        end,
        constancy: ids.length ? done / (ids.length * 7) : 0,
        attendance: held.length && ids.length ? attended / (held.length * ids.length) : null,
      };
    }),
  };
}
