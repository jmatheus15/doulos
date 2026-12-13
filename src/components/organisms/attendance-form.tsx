"use client";

import Link from "next/link";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { buttonVariants } from "@/components/atoms/ui/button";
import { Checkbox } from "@/components/atoms/ui/checkbox";
import { Label } from "@/components/atoms/ui/label";
import { Textarea } from "@/components/atoms/ui/textarea";
import { meetingWhen } from "@/components/molecules/meeting-card";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import type { AttendanceMeeting } from "@/types";

/** Lista de presença do encontro que já chegou (ADR 0029). */
export function AttendanceForm({ meeting, disciples }: { meeting: AttendanceMeeting; disciples: { id: string; name: string }[] }) {
  const [present, setPresent] = useState(new Set(meeting.present));
  const [summary, setSummary] = useState(meeting.summary);
  const save = useApiMutation(() => api("PUT", "/api/leader/attendance", { date: meeting.date, present: [...present], summary }));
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
      {/* Registro do encontro (ADR 0045): aparece na pauta do próximo, para dar continuidade */}
      <div className="grid gap-2">
        <Label htmlFor="meeting-summary">O que estudamos e decidimos (opcional)</Label>
        <Textarea
          id="meeting-summary"
          rows={3}
          maxLength={2000}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Ex.: estudamos João 15 e combinamos o retiro de março."
        />
      </div>
      <FormMessage error={save.error} success={save.isSuccess ? "Encontro salvo." : null} />
      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton pending={save.isPending}>Salvar encontro</SubmitButton>
        {/* Visitante de fora do app (ADR 0050): a data já vai com o dia deste encontro */}
        <Link href={`/lider/visitas?data=${meeting.date}#visitantes`} className={buttonVariants({ variant: "ghost" })}>
          <UserPlus aria-hidden /> Teve visitante?
        </Link>
      </div>
    </form>
  );
}
