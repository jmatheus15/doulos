"use client";

import { Check, Trash2, Undo2 } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import type { PrayerDTO } from "@/types";

/** Ações do dono sobre um pedido: marcar respondido/reabrir e apagar (com confirmação). */
export function PrayerActions({ prayer }: { prayer: PrayerDTO }) {
  const answer = useApiMutation(() => api("PATCH", `/api/prayers/${prayer.id}`, { answered: !prayer.answered }));
  const remove = useApiMutation(() => api("DELETE", `/api/prayers/${prayer.id}`));

  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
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
      <FormMessage error={answer.error ?? remove.error} />
    </div>
  );
}
