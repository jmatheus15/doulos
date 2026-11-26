"use client";

import { useActionState, useState } from "react";
import { saveDevotionalAction } from "@/actions/devotional";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { DevotionalDTO } from "@/types";

export function DevotionalForm({ today }: { today: DevotionalDTO | null }) {
  const [state, action] = useActionState(saveDevotionalAction, null);
  const [done, setDone] = useState(!!today);
  const [length, setLength] = useState(today?.reflection.length ?? 0);

  return (
    <form action={action} className="grid gap-4">
      <label className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 has-data-checked:border-primary has-data-checked:bg-primary/5">
        <Checkbox name="done" checked={done} onCheckedChange={setDone} />
        <span className="font-medium">Fiz meu devocional hoje</span>
      </label>

      <div className="grid gap-2">
        <Label htmlFor="passage">Passagem lida (opcional)</Label>
        <Input id="passage" name="passage" placeholder="Ex.: João 15:1-11" maxLength={120} defaultValue={today?.passage} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="reflection">O que Deus falou com você?</Label>
        <Textarea
          id="reflection"
          name="reflection"
          required
          minLength={10}
          maxLength={5000}
          rows={5}
          placeholder="Escreva o que você aprendeu, sentiu ou decidiu a partir da leitura…"
          defaultValue={today?.reflection}
          onChange={(e) => setLength(e.target.value.length)}
        />
        <p className="text-right text-xs text-muted-foreground tabular-nums">{length}/5000</p>
      </div>

      <FormMessage state={state} />
      <SubmitButton disabled={!done} size="lg" pendingText="Salvando…">
        {today ? "Atualizar devocional" : "Registrar devocional"}
      </SubmitButton>
    </form>
  );
}
