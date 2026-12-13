import { cn } from "@/lib/utils";

/** Os últimos 7 dias em bolinhas (o último é hoje), com o texto para leitor de tela (ADR 0047). */
export function WeekDots({ week }: { week: boolean[] }) {
  const done = week.filter(Boolean).length;
  return (
    <span className="flex items-center gap-1" role="img" aria-label={`${done} de 7 dias com devocional na última semana`}>
      {week.map((ok, i) => (
        <span key={i} className={cn("size-2 rounded-full", ok ? "bg-leaf" : "bg-input", i === week.length - 1 && "ring-2 ring-leaf/30")} />
      ))}
    </span>
  );
}
