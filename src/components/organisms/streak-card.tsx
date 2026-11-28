import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DayStatus, StreakInfo } from "@/types";

const plural = (n: number) => (n === 1 ? "dia" : "dias");

const weekday = (key: string) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "narrow", timeZone: "UTC" }).toUpperCase();

function message({ current, doneToday }: StreakInfo, viewer: "self" | "leader") {
  if (viewer === "leader") {
    if (doneToday) return "Fez o devocional hoje.";
    return current > 0 ? `Ainda não fez hoje; vinha de ${current} ${plural(current)} seguidos.` : "Sem devocional nos últimos dias.";
  }
  if (doneToday && current >= 7) return "Que constância! Continue firme.";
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
        {week.map((d, i) => (
          <li key={d.date} className="grid justify-items-center gap-1">
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-full",
                d.done ? "bg-flame text-white" : "border-2 border-dashed border-input",
                i === week.length - 1 && !d.done && "border-flame",
              )}
            >
              {d.done && <Flame className="size-4" aria-hidden />}
              <span className="sr-only">
                {d.date}: {d.done ? "feito" : "não feito"}
              </span>
            </span>
            <span className={cn("text-xs text-muted-foreground", i === week.length - 1 && "font-bold text-foreground")}>
              {i === week.length - 1 ? "Hoje" : weekday(d.date)}
            </span>
          </li>
        ))}
      </ol>

      <p className="text-sm text-muted-foreground">
        {viewer === "self" ? "Seu recorde é de" : "Recorde de"} <strong className="font-semibold text-foreground">{streak.longest} {plural(streak.longest)}</strong>, com{" "}
        <strong className="font-semibold text-foreground">{streak.total} {streak.total === 1 ? "devocional" : "devocionais"}</strong> no total.
      </p>
    </section>
  );
}
