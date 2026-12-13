"use client";

import { useState } from "react";
import { FormMessage } from "@/components/atoms/form-message";
import { Checkbox } from "@/components/atoms/ui/checkbox";
import { Label } from "@/components/atoms/ui/label";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import type { AccountDTO } from "@/types";

/** Lembrete diário também por e-mail (ADR 0022), na mesma hora da notificação (ADR 0053). Salva ao marcar. */
export function EmailReminderToggle({ enabled, email }: { enabled: boolean; email: string }) {
  const [on, setOn] = useState(enabled);
  const save = useApiMutation((value: boolean) => api<AccountDTO>("PATCH", "/api/me", { emailReminders: value }));

  return (
    <div className="grid gap-2">
      <Label className="cursor-pointer items-start gap-3 rounded-lg bg-muted p-3 font-normal">
        <Checkbox
          checked={on}
          disabled={save.isPending}
          onCheckedChange={(value) => {
            setOn(value);
            save.mutate(value, { onError: () => setOn(!value) }); // falhou: a caixa volta ao que está salvo
          }}
          className="mt-0.5"
        />
        <span>
          <span className="block font-medium">Também por e-mail</span>
          <span className="block text-sm break-all text-muted-foreground">Para {email}, nos dias em que você ainda não fez o devocional.</span>
        </span>
      </Label>
      <FormMessage error={save.error} success={save.isSuccess ? (on ? "Lembrete por e-mail ligado." : "Lembrete por e-mail desligado.") : null} />
    </div>
  );
}
