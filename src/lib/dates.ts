import type { DayStatus, StreakInfo } from "@/types";

const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });

/** Dia atual (YYYY-MM-DD) no fuso de Brasília. */
export function dayKey(d: Date = new Date()) {
  return fmt.format(d);
}

export function addDays(key: string, n: number) {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Sequência atual conta até hoje, ou até ontem se hoje ainda não foi feito. */
export function computeStreak(keys: string[], today = dayKey()): StreakInfo {
  const set = new Set(keys);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (set.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  let longest = 0;
  let run = 0;
  let prev = "";
  for (const k of [...set].sort()) {
    run = prev && addDays(prev, 1) === k ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = k;
  }
  return { current, longest, total: set.size, doneToday: set.has(today) };
}

export function lastDays(keys: string[], n: number, today = dayKey()): DayStatus[] {
  const set = new Set(keys);
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - n + 1);
    return { date, done: set.has(date) };
  });
}

const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "sáb., 28 de nov." → "Sáb., 28 de nov." (só a primeira letra; CSS capitalize deixava "De"). */
export function formatDay(key: string) {
  return upperFirst(
    new Date(`${key}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short", timeZone: "UTC" }),
  );
}

/** "Sábado, 28 de novembro" */
export function formatLongDay(key: string) {
  return upperFirst(
    new Date(`${key}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }),
  );
}

/** Dias desde `key` até hoje: "hoje", "ontem", "há 3 dias". */
export function sinceLabel(key: string | null, today = dayKey()) {
  if (!key) return "nunca registrou";
  const n = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${key}T00:00:00Z`)) / 86_400_000);
  return n <= 0 ? "hoje" : n === 1 ? "ontem" : `há ${n} dias`;
}
