"use client";

import { useState } from "react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Checkbox } from "@/components/atoms/ui/checkbox";
import { Label } from "@/components/atoms/ui/label";
import { meetingWhen } from "@/components/molecules/meeting-card";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import type { AttendanceMeeting } from "@/types";

/** Lista de presença do encontro que já chegou (ADR 0029). */
export function AttendanceForm({ meeting, disciples }: { meeting: AttendanceMeeting; disciples: { id: string; name: string }[] }) {
  const [present, setPresent] = useState(new Set(meeting.present));
  const save = useApiMutation(() => api("PUT", "/api/leader/attendance", { date: meeting.date, present: [...present] }));
  const toggle = (id: string, on: boolean) => setPresent((s) => (on ? new Set(s).add(id) : new Set([...s].filter((x) => x !== id))));

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <p className="text-sm text-muted-foreground">
        {meetingWhen(meeting)}, em {meeting.place}. {present.size} de {disciples.length} presentes.
      </p>
      <ul className="grid gap-1 sm:grid-cols-2">
        {disciples.map((d) => (
          <li key={d.id}>
            <Label className="cursor-pointer gap-3 rounded-lg p-2 font-normal hover:bg-muted">
              <Checkbox checked={present.has(d.id)} onCheckedChange={(on) => toggle(d.id, on)} />
              <span className="truncate">{d.name}</span>
            </Label>
          </li>
        ))}
      </ul>
      <FormMessage error={save.error} success={save.isSuccess ? "Presença salva." : null} />
      <SubmitButton pending={save.isPending} className="justify-self-start">
        Salvar presença
      </SubmitButton>
    </form>
  );
}
