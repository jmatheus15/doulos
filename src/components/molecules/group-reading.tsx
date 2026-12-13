import { BookOpen } from "lucide-react";
import { sinceLabel } from "@/lib/dates";
import type { GroupReading as Reading } from "@/types";

/** A leitura que o líder definiu para o grupo (ADR 0021); no plano, o capítulo do dia (ADR 0029). */
export function GroupReading({ reading }: { reading: Reading }) {
  return (
    <div className="flex gap-3 rounded-xl bg-secondary p-4">
      <BookOpen className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <div className="grid gap-1">
        <p className="text-sm text-muted-foreground">
          {reading.plan
            ? `Leitura do grupo, dia ${reading.plan.day} de ${reading.plan.total}`
            : `Leitura do grupo${reading.since ? `, definida ${sinceLabel(reading.since)}` : ""}`}
        </p>
        <p className="text-lg leading-snug font-semibold">{reading.passage}</p>
        {reading.note && <p className="text-sm whitespace-pre-line wrap-anywhere">{reading.note}</p>}
      </div>
    </div>
  );
}
