"use client";

import { useState } from "react";
import { CalendarClock, Trash2 } from "lucide-react";
import { EmptyState } from "@/components/atoms/empty-state";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Checkbox } from "@/components/atoms/ui/checkbox";
import { Input } from "@/components/atoms/ui/input";
import { Textarea } from "@/components/atoms/ui/textarea";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";
import { api } from "@/lib/api/client";
import { addDays, dayKey, formatDay } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { NoteDTO } from "@/types";

/** Anotações privadas do líder sobre um discípulo (ADR 0021), com próximo passo opcional (ADR 0043). */
export function LeaderNotes({ discipleId, notes }: { discipleId: string; notes: NoteDTO[] }) {
  const [text, setText] = useState("");
  const [followUpOn, setFollowUpOn] = useState("");
  const add = useApiMutation(() => api<NoteDTO>("POST", `/api/leader/disciples/${discipleId}/notes`, { text, ...(followUpOn && { followUpOn }) }), {
    onSuccess: () => {
      setText("");
      setFollowUpOn("");
    },
  });

  return (
    <div className="grid gap-4">
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add.mutate();
        }}
      >
        <label htmlFor="note-text" className="sr-only">
          Nova anotação
        </label>
        <Textarea
          id="note-text"
          required
          rows={3}
          maxLength={2000}
          placeholder="O que conversaram, como orar, o que acompanhar…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="note-follow-up" className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <CalendarClock className="size-4" aria-hidden /> Voltar a falar em (opcional)
          </label>
          <Input
            id="note-follow-up"
            type="date"
            min={dayKey()}
            max={addDays(dayKey(), 365)}
            value={followUpOn}
            onChange={(e) => setFollowUpOn(e.target.value)}
            className="w-40"
          />
        </div>
        <FormMessage error={add.error} />
        <SubmitButton size="sm" pending={add.isPending} className="justify-self-start">
          Salvar anotação
        </SubmitButton>
      </form>

      {notes.length === 0 ? (
        <EmptyState>Nenhuma anotação ainda.</EmptyState>
      ) : (
        <ul className="grid gap-3">
          {notes.map((n) => (
            <NoteItem key={n.id} discipleId={discipleId} note={n} />
          ))}
        </ul>
      )}
    </div>
  );
}

function NoteItem({ discipleId, note }: { discipleId: string; note: NoteDTO }) {
  const { removing, remove } = useUndoableDelete(`/api/leader/disciples/${discipleId}/notes/${note.id}`, "Anotação apagada.");
  if (removing) return null;
  return (
    <li className="grid gap-1 rounded-lg bg-muted p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{formatDay(dayKey(new Date(note.createdAt)))}</p>
        <Button type="button" variant="ghost" size="icon" onClick={remove} aria-label="Apagar anotação">
          <Trash2 aria-hidden />
        </Button>
      </div>
      <p className="whitespace-pre-line wrap-anywhere">{note.text}</p>
      {note.followUpOn && <FollowUpToggle discipleId={discipleId} note={note} />}
    </li>
  );
}

/** Próximo passo da anotação: marcar como feito tira do painel Hoje (ADR 0043). */
function FollowUpToggle({ discipleId, note }: { discipleId: string; note: NoteDTO }) {
  const toggle = useApiMutation(() => api("PATCH", `/api/leader/disciples/${discipleId}/notes/${note.id}`, { done: !note.done }));
  const late = !note.done && note.followUpOn! < dayKey();
  return (
    <label className={cn("flex cursor-pointer items-center gap-2 text-sm", late ? "text-destructive" : "text-muted-foreground")}>
      <Checkbox checked={note.done} disabled={toggle.isPending} onCheckedChange={() => toggle.mutate()} />
      <span className={cn(note.done && "line-through")}>Voltar a falar em {formatDay(note.followUpOn!)}</span>
      {toggle.error && <span role="alert">{toggle.error.message}</span>}
    </label>
  );
}
