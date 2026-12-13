"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { EmptyState } from "@/components/atoms/empty-state";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Textarea } from "@/components/atoms/ui/textarea";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";
import { api } from "@/lib/api/client";
import { dayKey, formatDay } from "@/lib/dates";
import type { NoteDTO } from "@/types";

/** Anotações privadas do líder sobre um discípulo: escrever e apagar (ADR 0021). */
export function LeaderNotes({ discipleId, notes }: { discipleId: string; notes: NoteDTO[] }) {
  const [text, setText] = useState("");
  const add = useApiMutation(() => api<NoteDTO>("POST", `/api/leader/disciples/${discipleId}/notes`, { text }), { onSuccess: () => setText("") });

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
      <p className="whitespace-pre-line">{note.text}</p>
    </li>
  );
}
