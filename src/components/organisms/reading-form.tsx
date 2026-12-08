"use client";

import { useState } from "react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Input } from "@/components/atoms/ui/input";
import { Textarea } from "@/components/atoms/ui/textarea";
import { Field } from "@/components/molecules/field";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import type { GroupReading } from "@/types";

/** O líder define (ou tira) a passagem que o grupo inteiro lê (ADR 0021). */
export function ReadingForm({ reading }: { reading: GroupReading | null }) {
  const [passage, setPassage] = useState(reading?.passage ?? "");
  const [note, setNote] = useState(reading?.note ?? "");
  const save = useApiMutation(() => api<GroupReading>("PUT", "/api/leader/reading", { passage, note }));
  const clear = useApiMutation(() => api("DELETE", "/api/leader/reading"), {
    onSuccess: () => {
      setPassage("");
      setNote("");
    },
  });

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Field id="reading-passage" label="Passagem">
        <Input id="reading-passage" required minLength={2} maxLength={120} placeholder="Ex.: Evangelho de João" value={passage} onChange={(e) => setPassage(e.target.value)} />
      </Field>
      <Field id="reading-note" label="Recado para o grupo (opcional)">
        <Textarea id="reading-note" rows={2} maxLength={300} placeholder="Ex.: um capítulo por dia; no sábado conversamos." value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <FormMessage error={save.error ?? clear.error} success={save.isSuccess ? "Leitura salva. O grupo já vê na tela de hoje." : clear.isSuccess ? "Leitura retirada." : null} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={save.isPending}>Salvar leitura</SubmitButton>
        {reading && (
          <Button type="button" variant="ghost" disabled={clear.isPending} onClick={() => clear.mutate()}>
            Tirar leitura
          </Button>
        )}
      </div>
    </form>
  );
}
