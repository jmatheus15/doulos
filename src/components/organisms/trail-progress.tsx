import { EmptyState } from "@/components/atoms/empty-state";
import { formatDay, dayKey } from "@/lib/dates";
import type { TrailProgress as Progress } from "@/types";

/** O que o líder vê da trilha de um discípulo: etapa atual, progresso e respostas (ADR 0028). */
export function TrailProgress({ trail }: { trail: Progress }) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <div className="flex h-2 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${trail.done} de ${trail.total} lições concluídas`}>
          <div className="bg-leaf" style={{ width: `${(trail.done / trail.total) * 100}%` }} />
        </div>
        <p className="text-sm text-muted-foreground">
          <strong className="font-semibold text-foreground">{trail.done}</strong> de {trail.total} lições
          {trail.current ? `, na etapa ${trail.current}` : ", trilha concluída"}
        </p>
      </div>
      {trail.answers.length === 0 ? (
        <EmptyState>Ainda não concluiu nenhuma lição.</EmptyState>
      ) : (
        <ul className="grid gap-3">
          {trail.answers.map((a) => (
            <li key={a.slug} className="grid gap-1 rounded-lg bg-muted p-3">
              <p className="text-sm text-muted-foreground">
                {a.stage}, {formatDay(dayKey(new Date(a.completedAt)))}
              </p>
              <p className="font-semibold">{a.title}</p>
              <p className="font-serif whitespace-pre-line wrap-anywhere">{a.answer}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
