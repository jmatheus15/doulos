"use client";

import { useState } from "react";
import { Check, MessageSquarePlus, Trash2, Undo2 } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Textarea } from "@/components/atoms/ui/textarea";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import type { PrayerDTO } from "@/types";

/** Ações do dono sobre um pedido: atualizar, marcar respondido/reabrir e apagar (com confirmação). */
export function PrayerActions({ prayer }: { prayer: PrayerDTO }) {
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const answer = useApiMutation(() => api("PATCH", `/api/prayers/${prayer.id}`, { answered: !prayer.answered }));
  const remove = useApiMutation(() => api("DELETE", `/api/prayers/${prayer.id}`));
  const update = useApiMutation(() => api("POST", `/api/prayers/${prayer.id}/updates`, { text }), {
    onSuccess: () => {
      setText("");
      setWriting(false);
    },
  });

  return (
    <div className="grid gap-2">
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
        <form
          className="ml-auto"
          onSubmit={(e) => {
            e.preventDefault();
            remove.mutate();
          }}
        >
          <SubmitButton variant="ghost" size="sm" pending={remove.isPending} confirmText="Apagar este pedido de oração? Não dá para desfazer." className="text-destructive">
            <Trash2 aria-hidden /> Apagar
          </SubmitButton>
        </form>
      </div>
      <FormMessage error={answer.error ?? remove.error ?? update.error} success={update.isSuccess ? "Atualização enviada." : null} />
    </div>
  );
}
