"use client";

import { useState } from "react";
import { Lock, Users } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Textarea } from "@/components/atoms/ui/textarea";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { PrayerDTO, PrayerVisibility } from "@/types";

const options: { value: PrayerVisibility; label: string; hint: string; Icon: typeof Lock }[] = [
  { value: "leader", label: "Só meu líder", hint: "Ninguém mais do grupo vê", Icon: Lock },
  { value: "group", label: "Todo o grupo", hint: "Aparece no mural do grupo", Icon: Users },
];

export function PrayerForm() {
  const [text, setText] = useState("");
  const [visibility, setVisibility] = useState<PrayerVisibility>("leader");
  const create = useApiMutation((body: { text: string; visibility: PrayerVisibility }) => api<PrayerDTO>("POST", "/api/prayers", body), {
    onSuccess: () => setText(""),
  });
  const sentTo = create.data?.visibility === "group" ? "Pedido compartilhado com o grupo" : "Pedido enviado só para o líder";

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate({ text, visibility });
      }}
    >
      <Textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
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
            <input type="radio" name="visibility" value={value} checked={visibility === value} onChange={() => setVisibility(value)} className="sr-only" />
            <span className="flex items-center gap-1.5 font-semibold">
              <Icon className="size-4" aria-hidden /> {label}
            </span>
            <span className="text-muted-foreground">{hint}</span>
          </label>
        ))}
      </fieldset>
      <FormMessage error={create.error} success={create.isSuccess ? sentTo : null} />
      <SubmitButton size="lg" pending={create.isPending} pendingText="Enviando…">
        {visibility === "group" ? "Compartilhar com o grupo" : "Enviar para o líder"}
      </SubmitButton>
    </form>
  );
}
