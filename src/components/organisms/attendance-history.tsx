import { Check, X } from "lucide-react";
import { EmptyState } from "@/components/atoms/empty-state";
import { formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** Últimos encontros com presença marcada, na página do discípulo (ADR 0029). */
export function AttendanceHistory({ attendance }: { attendance: { date: string; present: boolean }[] }) {
  if (attendance.length === 0) return <EmptyState>Nenhum encontro com presença marcada ainda.</EmptyState>;
  const went = attendance.filter((a) => a.present).length;
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted-foreground">
        Esteve em <strong className="font-semibold text-foreground">{went}</strong> dos últimos {attendance.length} {attendance.length === 1 ? "encontro" : "encontros"}.
      </p>
      <ul className="flex flex-wrap gap-2">
        {attendance.map((a) => (
          <li
            key={a.date}
            className={cn("flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium", a.present ? "bg-leaf-soft text-leaf" : "bg-muted text-muted-foreground")}
          >
            {a.present ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
            {formatDay(a.date)}
            <span className="sr-only">{a.present ? "presente" : "ausente"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
