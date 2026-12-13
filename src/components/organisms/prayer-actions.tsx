"use client";

import { useState } from "react";
import { Check, MessageSquarePlus, Trash2, Undo2 } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Textarea } from "@/components/atoms/ui/textarea";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";
import { api } from "@/lib/api/client";
import { useToast } from "@/store/toast";
import type { PrayerDTO } from "@/types";

/** Ações do dono sobre um pedido: atualizar, marcar respondido/reabrir e apagar, com "Desfazer" (ADR 0038). */
export function PrayerActions({ prayer }: { prayer: PrayerDTO }) {
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const show = useToast((s) => s.show);
  const reopen = useApiMutation(() => api("PATCH", `/api/prayers/${prayer.id}`, { answered: false }));
  const answer = useApiMutation(() => api("PATCH", `/api/prayers/${prayer.id}`, { answered: !prayer.answered }), {
    onSuccess: () => !prayer.answered && show({ message: "Pedido marcado como respondido. Glória a Deus!", undo: () => reopen.mutate() }),
  });
  const { removing, remove } = useUndoableDelete(`/api/prayers/${prayer.id}`, "Pedido de oração apagado.");
  const update = useApiMutation(() => api("POST", `/api/prayers/${prayer.id}/updates`, { text }), {
    onSuccess: () => {
      setText("");
      setWriting(false);
    },
  });

  return (
    <div className="grid gap-2" data-removing={removing || undefined}>
      {writing && (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            update.mutate();
          }}
        >
          <label htmlFor={`update-${prayer.id}`} className="text-sm font-medium">
            Como está este pedido?
          </label>
          <Textarea
            id={`update-${prayer.id}`}
            required
            minLength={3}
            maxLength={500}
            rows={2}
            placeholder="Ex.: minha avó saiu da UTI!"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Quem está orando por você recebe um aviso.</p>
          <div className="flex gap-2">
            <SubmitButton size="sm" pending={update.isPending}>
              Enviar atualização
            </SubmitButton>
            <Button type="button" size="sm" variant="ghost" onClick={() => setWriting(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        {!prayer.answered && !writing && (
          <Button type="button" variant="outline" size="sm" onClick={() => setWriting(true)}>
            <MessageSquarePlus aria-hidden /> Atualizar
          </Button>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            answer.mutate();
          }}
        >
          <SubmitButton variant="outline" size="sm" pending={answer.isPending}>
            {prayer.answered ? <Undo2 aria-hidden /> : <Check aria-hidden />}
            {prayer.answered ? "Reabrir" : "Deus respondeu"}
          </SubmitButton>
        </form>
        <Button type="button" variant="ghost" size="sm" onClick={remove} className="ml-auto text-destructive">
          <Trash2 aria-hidden /> Apagar
        </Button>
      </div>
      <FormMessage error={answer.error ?? reopen.error ?? update.error} success={update.isSuccess ? "Atualização enviada." : null} />
    </div>
  );
}
