"use client";

import { useActionState } from "react";
import { createPrayerAction } from "@/actions/prayer";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Textarea } from "@/components/ui/textarea";

// O React 19 limpa sozinho o formulário depois da action; não precisa de useEffect.
export function PrayerForm() {
  const [state, action] = useActionState(createPrayerAction, null);

  return (
    <form action={action} className="grid gap-3">
      <Textarea name="text" required minLength={3} maxLength={500} rows={3} aria-label="Novo pedido de oração" placeholder="Pelo que você quer que o grupo ore?" />
      <FormMessage state={state} />
      <SubmitButton pendingText="Enviando…">Adicionar pedido</SubmitButton>
    </form>
  );
}
