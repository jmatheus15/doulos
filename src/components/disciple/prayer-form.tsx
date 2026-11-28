"use client";

import { useActionState, useState } from "react";
import { Lock, Users } from "lucide-react";
import { createPrayerAction } from "@/actions/prayer";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { PrayerVisibility } from "@/types";

const options: { value: PrayerVisibility; label: string; hint: string; Icon: typeof Lock }[] = [
  { value: "leader", label: "Só meu líder", hint: "Ninguém mais do grupo vê", Icon: Lock },
  { value: "group", label: "Todo o grupo", hint: "Aparece no mural do grupo", Icon: Users },
];

export function PrayerForm() {
  const [state, action] = useActionState(createPrayerAction, null);
  const [visibility, setVisibility] = useState<PrayerVisibility>("leader");

  return (
    <form action={action} className="grid gap-4">
      <Textarea
        name="text"
        required
        minLength={3}
        maxLength={500}
        rows={3}
        aria-label="Novo pedido de oração"
        placeholder="Pelo que você quer que orem por você?"
        className="text-base"
      />
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="mb-2 text-sm font-medium">Quem pode ver</legend>
        {options.map(({ value, label, hint, Icon }) => (
          <label
            key={value}
            className={cn(
              "cursor-pointer rounded-lg border-2 p-3 text-sm transition-colors has-focus-visible:outline-2 has-focus-visible:outline-ring",
              visibility === value ? "border-primary bg-primary/5" : "border-border hover:bg-muted",
            )}
          >
            <input
              type="radio"
              name="visibility"
              value={value}
              checked={visibility === value}
              onChange={() => setVisibility(value)}
              className="sr-only"
            />
            <span className="flex items-center gap-1.5 font-semibold">
              <Icon className="size-4" aria-hidden /> {label}
            </span>
            <span className="text-muted-foreground">{hint}</span>
          </label>
        ))}
      </fieldset>
      <FormMessage state={state} />
      <SubmitButton size="lg" pendingText="Enviando…">
        {visibility === "group" ? "Compartilhar com o grupo" : "Enviar para o líder"}
      </SubmitButton>
    </form>
  );
}
