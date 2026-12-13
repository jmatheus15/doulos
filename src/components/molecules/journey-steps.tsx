import { Check } from "lucide-react";
import { JOURNEY_STEPS } from "@/lib/journey";
import { cn } from "@/lib/utils";

/** "8 de março de 2026" */
const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** A jornada vista pelo discípulo (ADR 0054): as quatro etapas, com a data das que o líder já marcou. */
export function JourneySteps({ journey }: { journey: { step: string; date: string }[] }) {
  const dates = new Map(journey.map((j) => [j.step, j.date]));
  return (
    <ol className="grid gap-2">
      {JOURNEY_STEPS.map((s) => {
        const date = dates.get(s.id);
        return (
          <li key={s.id} className={cn("flex items-center gap-3 rounded-xl p-3", date ? "bg-leaf-soft" : "bg-muted")}>
            <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full border-2", date ? "border-leaf text-leaf" : "border-dashed border-muted-foreground/40")} aria-hidden>
              {date && <Check className="size-4" />}
            </span>
            <div className="min-w-0">
              <p className={cn("font-medium", !date && "text-muted-foreground")}>{s.label}</p>
              <p className="text-sm text-muted-foreground">{date ? longDate(date) : "Ainda pela frente"}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
