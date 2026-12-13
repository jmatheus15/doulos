"use client";

import { useState } from "react";
import { FormMessage } from "@/components/atoms/form-message";
import { NativeSelect } from "@/components/atoms/native-select";
import { Field } from "@/components/molecules/field";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { REMINDER_HOURS } from "@/lib/reminder-hours";

/** Hora do lembrete diário (ADR 0053). Salva ao escolher; vale para a notificação e para o e-mail. */
export function ReminderHourPicker({ hour }: { hour: number }) {
  const [value, setValue] = useState(hour);
  const save = useApiMutation((h: number) => api("PATCH", "/api/me", { reminderHour: h }));

  return (
    <div className="grid gap-2">
      <Field id="reminder-hour" label="Hora do lembrete" hint="Chega perto dessa hora, só nos dias em que você ainda não fez o devocional.">
        <NativeSelect
          id="reminder-hour"
          value={value}
          disabled={save.isPending}
          onChange={(e) => {
            const h = Number(e.target.value);
            const before = value;
            setValue(h);
            save.mutate(h, { onError: () => setValue(before) });
          }}
          className="justify-self-start"
        >
          {REMINDER_HOURS.map((h) => (
            <option key={h} value={h}>
              {h}h
            </option>
          ))}
        </NativeSelect>
      </Field>
      <FormMessage error={save.error} success={save.isSuccess ? `Lembrete às ${value}h.` : null} />
    </div>
  );
}
