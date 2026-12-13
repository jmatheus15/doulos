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

/** Dias corridos de `from` até `to` (YYYY-MM-DD). */
export function diffDays(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Uma folga (dia perdido que não zera a sequência) a cada 7 dias. ADR 0020. */
export const GRACE_EVERY = 7;

/** Marcos de constância celebrados no app. ADR 0020. */
export const MILESTONES = [7, 30, 100, 365];

/** Próximo marco depois de `n` dias, ou null se já passou de todos. */
export const nextMilestone = (n: number) => MILESTONES.find((m) => m > n) ?? null;

const canRest = (graceDays: string[], day: string) => !graceDays.length || diffDays(graceDays.at(-1)!, day) >= GRACE_EVERY;

/**
 * Sequência atual conta até hoje, ou até ontem se hoje ainda não foi feito.
 * Um único dia perdido vira folga se não houve outra folga nos 7 dias anteriores (ADR 0020).
 */
export function computeStreak(keys: string[], today = dayKey()): StreakInfo {
  const days = [...new Set(keys)].sort();
  let run = 0;
  let longest = 0;
  let graceDays: string[] = [];
  let prev = "";
  for (const k of days) {
    const skipped = prev && addDays(prev, 1);
    if (prev && skipped === k) run++;
    else if (skipped && addDays(prev, 2) === k && canRest(graceDays, skipped)) {
      run++;
      graceDays.push(skipped);
    } else {
      run = 1;
      graceDays = [];
    }
    longest = Math.max(longest, run);
    prev = k;
  }
  const yesterday = addDays(today, -1);
  let current = 0;
  if (prev === today || prev === yesterday) current = run;
  else if (prev === addDays(today, -2) && canRest(graceDays, yesterday)) {
    current = run; // ontem foi a folga; hoje ainda dá para continuar
    graceDays = [...graceDays, yesterday];
  }
  return { current, longest, total: days.length, doneToday: prev === today, graceDays: current ? graceDays : [] };
}

export function lastDays(keys: string[], n: number, today = dayKey()): DayStatus[] {
  const set = new Set(keys);
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - n + 1);
    return { date, done: set.has(date) };
  });
}

/** Nome do dia da semana pelo número (0 = domingo), como nos encontros fixos (ADR 0049). */
export const WEEKDAY_NAMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Calendário do ano: 53 semanas de domingo a sábado, terminando hoje. */
export function yearDays(keys: string[], today = dayKey()): DayStatus[] {
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay(); // 0 = domingo
  return lastDays(keys, 52 * 7 + weekday + 1, today);
}

/** Dia da semana abreviado: "Seg", "Qua", "Qui"… A inicial sozinha repetia ("Q Q", "S S"). */
export const weekdayShort = (key: string) =>
  upperFirst(new Date(`${key}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" }).replace(".", ""));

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
  const n = diffDays(key, today);
  return n <= 0 ? "hoje" : n === 1 ? "ontem" : `há ${n} dias`;
}
