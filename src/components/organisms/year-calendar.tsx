import { formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { DayStatus } from "@/types";

const month = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("pt-BR", { month: "short", timeZone: "UTC" }).replace(".", "");

/**
 * Calendário do ano (ADR 0020): uma coluna por semana, de domingo a sábado.
 * `flex-row-reverse` faz a rolagem começar na semana atual no celular, sem JavaScript.
 */
export function YearCalendar({ days, graceDays = [] }: { days: DayStatus[]; graceDays?: string[] }) {
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7));
  const total = days.filter((d) => d.done).length;

  return (
    <div className="grid gap-2">
      <div className="flex flex-row-reverse overflow-x-auto pb-2">
        <div className="flex gap-[3px]" role="img" aria-label={`${total} ${total === 1 ? "devocional" : "devocionais"} nos últimos 12 meses`}>
          {weeks.map((week) => {
            const first = week.find((d) => d.date.endsWith("-01"));
            return (
              <div key={week[0].date} className="grid grid-rows-[1rem_repeat(7,0.75rem)] gap-[3px]">
                <span className="text-[10px] leading-4 whitespace-nowrap text-muted-foreground">{first ? month(first.date) : ""}</span>
                {week.map((d) => (
                  <span
                    key={d.date}
                    title={`${formatDay(d.date)}: ${d.done ? "feito" : graceDays.includes(d.date) ? "folga" : "não feito"}`}
                    className={cn(
                      "size-3 rounded-[3px]",
                      d.done ? "bg-flame" : graceDays.includes(d.date) ? "bg-flame-soft ring-1 ring-flame/40 ring-inset" : "bg-muted",
                    )}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        <strong className="font-semibold text-foreground">{total}</strong> {total === 1 ? "devocional" : "devocionais"} nos últimos 12 meses.
      </p>
    </div>
  );
}
