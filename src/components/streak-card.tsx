import { Flame } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { DayStatus, StreakInfo } from "@/types";

const weekday = (key: string) =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "narrow", timeZone: "UTC" });

function message({ current, doneToday }: StreakInfo) {
  if (doneToday && current >= 7) return "Que constância! Continue firme.";
  if (doneToday) return "Feito hoje. Volte amanhã para manter a chama acesa.";
  if (current > 0) return `Faça o devocional hoje para não perder ${current} ${current === 1 ? "dia" : "dias"}.`;
  return "Comece hoje uma nova sequência.";
}

export function StreakCard({ streak, week }: { streak: StreakInfo; week: DayStatus[] }) {
  return (
    <Card>
      <CardContent className="grid gap-4">
        <div className="flex items-center gap-4">
          <div
            className={cn(
              "flex size-14 shrink-0 items-center justify-center rounded-full",
              streak.current > 0 ? "bg-amber-100 text-amber-600" : "bg-muted text-muted-foreground",
            )}
          >
            <Flame className="size-7" aria-hidden />
          </div>
          <div>
            <p className="text-3xl font-bold tabular-nums">
              {streak.current} <span className="text-base font-medium">{streak.current === 1 ? "dia" : "dias"}</span>
            </p>
            <p className="text-sm text-muted-foreground">{message(streak)}</p>
          </div>
        </div>

        <ol className="grid grid-cols-7 gap-1 text-center" aria-label="Últimos 7 dias">
          {week.map((d) => (
            <li key={d.date} className="grid gap-1 text-xs text-muted-foreground">
              <span
                className={cn(
                  "mx-auto flex size-8 items-center justify-center rounded-full border",
                  d.done ? "border-amber-500 bg-amber-500 text-white" : "border-dashed",
                )}
                aria-label={`${d.date}: ${d.done ? "feito" : "não feito"}`}
              >
                {d.done && <Flame className="size-4" aria-hidden />}
              </span>
              <span className="uppercase">{weekday(d.date)}</span>
            </li>
          ))}
        </ol>

        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-md bg-muted/60 p-2">
            <dt className="text-muted-foreground">Maior sequência</dt>
            <dd className="font-semibold tabular-nums">{streak.longest} {streak.longest === 1 ? "dia" : "dias"}</dd>
          </div>
          <div className="rounded-md bg-muted/60 p-2">
            <dt className="text-muted-foreground">Total de devocionais</dt>
            <dd className="font-semibold tabular-nums">{streak.total}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
