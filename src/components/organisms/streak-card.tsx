import { Award, Flame, Pause } from "lucide-react";
import { MILESTONES, addDays, dayKey, nextMilestone } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { DayStatus, StreakInfo } from "@/types";

const plural = (n: number) => (n === 1 ? "dia" : "dias");

const weekday = (key: string) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "narrow", timeZone: "UTC" }).toUpperCase();

function message({ current, doneToday, graceDays }: StreakInfo, viewer: "self" | "leader") {
  const milestone = doneToday && MILESTONES.includes(current);
  if (viewer === "leader") {
    if (milestone) return `Chegou hoje a ${current} dias seguidos!`;
    if (doneToday) return "Fez o devocional hoje.";
    return current > 0 ? `Ainda não fez hoje; vinha de ${current} ${plural(current)} seguidos.` : "Sem devocional nos últimos dias.";
  }
  if (milestone) return `Você chegou a ${current} dias seguidos! Glória a Deus!`;
  if (doneToday && current >= 7) return "Que constância! Continue firme.";
  if (!doneToday && current > 0 && graceDays.includes(addDays(dayKey(), -1)))
    return `Ontem ficou como folga. Faça hoje para manter ${current} ${plural(current)}.`;
  if (doneToday) return "Feito hoje. Volte amanhã para manter a chama acesa.";
  if (current > 0) return `Faça o devocional hoje para não perder ${current} ${current === 1 ? "dia" : "dias"}.`;
  return "Comece hoje uma nova sequência.";
}

/** Faixa de constância: dias seguidos, os últimos 7 dias e os recordes. */
export function StreakCard({ streak, week, viewer = "self" }: { streak: StreakInfo; week: DayStatus[]; viewer?: "self" | "leader" }) {
  return (
    <section aria-label="Constância" className="grid gap-4">
      <div className="flex items-center gap-4">
        <span
          className={cn(
            "flex size-14 shrink-0 items-center justify-center rounded-full",
            streak.current > 0 ? "bg-flame-soft text-flame" : "bg-muted text-muted-foreground",
          )}
        >
          <Flame className="size-7" aria-hidden />
        </span>
        <div>
          <p className="text-3xl leading-none font-bold tracking-tight tabular-nums">
            {streak.current} <span className="text-lg font-semibold">{streak.current === 1 ? "dia" : "dias seguidos"}</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{message(streak, viewer)}</p>
        </div>
      </div>

      <ol className="grid grid-cols-7 gap-1 text-center" aria-label="Últimos 7 dias">
        {week.map((d, i) => {
          const rest = !d.done && streak.graceDays.includes(d.date);
          return (
          <li key={d.date} className="grid justify-items-center gap-1">
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-full",
                d.done ? "bg-flame text-white" : rest ? "bg-flame-soft text-flame" : "border-2 border-dashed border-input",
                i === week.length - 1 && !d.done && "border-flame",
              )}
            >
              {d.done && <Flame className="size-4" aria-hidden />}
              {rest && <Pause className="size-4" aria-hidden />}
              <span className="sr-only">
                {d.date}: {d.done ? "feito" : rest ? "folga" : "não feito"}
              </span>
            </span>
            <span className={cn("text-xs text-muted-foreground", i === week.length - 1 && "font-bold text-foreground")}>
              {i === week.length - 1 ? "Hoje" : weekday(d.date)}
            </span>
          </li>
          );
        })}
      </ol>

      <Milestones streak={streak} viewer={viewer} />

      <p className="text-sm text-muted-foreground">
        {viewer === "self" ? "Seu recorde é de" : "Recorde de"} <strong className="font-semibold text-foreground">{streak.longest} {plural(streak.longest)}</strong>, com{" "}
        <strong className="font-semibold text-foreground">{streak.total} {streak.total === 1 ? "devocional" : "devocionais"}</strong> no total.
        {viewer === "self" && " Um dia perdido por semana vira folga e não zera a sequência."}
      </p>
    </section>
  );
}

/** Marcos de 7, 30, 100 e 365 dias: acesos os que a maior sequência já alcançou (ADR 0020). */
function Milestones({ streak, viewer }: { streak: StreakInfo; viewer: "self" | "leader" }) {
  const next = nextMilestone(streak.current);
  return (
    <div className="grid gap-2">
      <ul className="grid grid-cols-4 gap-1.5" aria-label="Marcos de constância">
        {MILESTONES.map((m) => {
          const reached = streak.longest >= m;
          return (
            <li
              key={m}
              className={cn(
                "flex items-center justify-center gap-1 rounded-full px-1 py-1 text-xs font-semibold whitespace-nowrap tabular-nums",
                reached ? "bg-flame-soft text-flame" : "bg-muted text-muted-foreground",
              )}
            >
              <Award className="size-3.5" aria-hidden />
              {m} dias
              <span className="sr-only">{reached ? "(alcançado)" : "(ainda não)"}</span>
            </li>
          );
        })}
      </ul>
      {viewer === "self" && next && streak.current > 0 && (
        <p className="text-sm text-muted-foreground">
          Faltam <strong className="font-semibold text-foreground">{next - streak.current} {plural(next - streak.current)}</strong> para o marco de {next} dias.
        </p>
      )}
    </div>
  );
}
