"use client";

import Link from "next/link";
import { Checkbox } from "@/components/atoms/ui/checkbox";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { dayKey, diffDays, formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { FollowUp } from "@/types";

const when = (date: string, today = dayKey()) => {
  const n = diffDays(today, date);
  return n < 0 ? `Atrasado ${-n === 1 ? "1 dia" : `${-n} dias`}` : n === 0 ? "Hoje" : n === 1 ? "Amanhã" : formatDay(date);
};

/** Próximos passos das anotações (ADR 0043): atrasados e da semana. Marcar como feito tira da lista. */
export function FollowUps({ items }: { items: FollowUp[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="grid gap-2">
      {items.map((f) => (
        <FollowUpItem key={f.noteId} item={f} />
      ))}
    </ul>
  );
}

function FollowUpItem({ item: f }: { item: FollowUp }) {
  const done = useApiMutation(() => api("PATCH", `/api/leader/disciples/${f.discipleId}/notes/${f.noteId}`, { done: true }));
  const late = f.followUpOn < dayKey();
  return (
    <li className="flex items-start gap-3 rounded-xl border bg-card p-3">
      <Checkbox
        checked={done.isPending || done.isSuccess}
        disabled={done.isPending}
        onCheckedChange={() => done.mutate()}
        aria-label={`Marcar como feito: ${f.text}`}
        className="mt-1"
      />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <p className={cn("text-xs font-semibold", late ? "text-destructive" : "text-muted-foreground")}>{when(f.followUpOn)}</p>
        <p className="whitespace-pre-line wrap-anywhere">{f.text}</p>
        <Link href={`/lider/discipulos/${f.discipleId}#anotacoes`} className="text-sm text-primary underline-offset-4 hover:underline">
          {f.name}
        </Link>
        {done.error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {done.error.message}
          </p>
        )}
      </div>
    </li>
  );
}
