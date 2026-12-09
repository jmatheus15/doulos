"use client";

import { useState } from "react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Input } from "@/components/atoms/ui/input";
import { Field } from "@/components/molecules/field";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { dayKey } from "@/lib/dates";
import type { GroupMeeting } from "@/types";

/** O líder marca (ou tira) o próximo encontro; o grupo vê na tela de hoje (ADR 0026). */
export function MeetingForm({ meeting }: { meeting: GroupMeeting | null }) {
  const [date, setDate] = useState(meeting?.date ?? "");
  const [time, setTime] = useState(meeting?.time ?? "19:30");
  const [place, setPlace] = useState(meeting?.place ?? "");
  const save = useApiMutation(() => api<GroupMeeting>("PUT", "/api/leader/meeting", { date, time, place }));
  const clear = useApiMutation(() => api("DELETE", "/api/leader/meeting"), {
    onSuccess: () => {
      setDate("");
      setPlace("");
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
      <div className="grid grid-cols-2 gap-3">
        <Field id="meeting-date" label="Data">
          <Input id="meeting-date" type="date" required min={dayKey()} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field id="meeting-time" label="Horário">
          <Input id="meeting-time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
      </div>
      <Field id="meeting-place" label="Local">
        <Input id="meeting-place" required minLength={2} maxLength={120} placeholder="Ex.: Casa do Pr. Marcos" value={place} onChange={(e) => setPlace(e.target.value)} />
      </Field>
      <FormMessage error={save.error ?? clear.error} success={save.isSuccess ? "Encontro marcado. O grupo já vê na tela de hoje." : clear.isSuccess ? "Encontro retirado." : null} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={save.isPending}>Salvar encontro</SubmitButton>
        {meeting && (
          <Button type="button" variant="ghost" disabled={clear.isPending} onClick={() => clear.mutate()}>
            Tirar encontro
          </Button>
        )}
      </div>
    </form>
  );
}
