"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Input } from "@/components/atoms/ui/input";
import { Checkbox } from "@/components/atoms/ui/checkbox";
import { Label } from "@/components/atoms/ui/label";
import { Textarea } from "@/components/atoms/ui/textarea";
import { meetingWhen } from "@/components/molecules/meeting-card";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import type { AttendanceMeeting, VisitorDTO } from "@/types";

/** Lista de presença do encontro que já chegou (ADR 0029), com os visitantes na mesma tela (ADR 0051). */
export function AttendanceForm({ meeting, disciples }: { meeting: AttendanceMeeting; disciples: { id: string; name: string }[] }) {
  const [present, setPresent] = useState(new Set(meeting.present));
  const [summary, setSummary] = useState(meeting.summary);
  const [guests, setGuests] = useState(new Set(meeting.visitors.filter((v) => v.present).map((v) => v.id)));
  const [newGuest, setNewGuest] = useState("");
  const save = useApiMutation(() => api("PUT", "/api/leader/attendance", { date: meeting.date, present: [...present], summary, visitors: [...guests] }));
  // Visitante novo já entra marcado neste encontro: o POST grava a visita e o id vai para a lista marcada
  const addGuest = useApiMutation(() => api<VisitorDTO>("POST", "/api/leader/visitors", { name: newGuest, date: meeting.date }), {
    onSuccess: (v) => {
      setGuests((s) => new Set(s).add(v.id));
      setNewGuest("");
    },
  });
  const flip = (set: typeof setPresent) => (id: string, on: boolean) => set((s) => (on ? new Set(s).add(id) : new Set([...s].filter((x) => x !== id))));
  const toggle = flip(setPresent);
  const toggleGuest = flip(setGuests);

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <p className="text-sm text-muted-foreground">
        {meetingWhen(meeting)}, em {meeting.place}. {present.size} de {disciples.length} presentes
        {guests.size > 0 && `, mais ${guests.size} ${guests.size === 1 ? "visitante" : "visitantes"}`}.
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
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">Visitantes</legend>
        {meeting.visitors.length > 0 && (
          <ul className="grid gap-1 sm:grid-cols-2">
            {meeting.visitors.map((v) => (
              <li key={v.id}>
                <Label className="cursor-pointer gap-3 rounded-lg p-2 font-normal hover:bg-muted">
                  <Checkbox checked={guests.has(v.id)} onCheckedChange={(on) => toggleGuest(v.id, on)} />
                  <span className="truncate">{v.name}</span>
                </Label>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <label htmlFor="new-guest" className="sr-only">
            Nome do visitante novo
          </label>
          <Input
            id="new-guest"
            maxLength={60}
            autoComplete="off"
            placeholder="Visitante novo: nome"
            value={newGuest}
            onChange={(e) => setNewGuest(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault(); // Enter aqui adiciona o visitante, não salva o encontro
              if (newGuest.trim().length >= 2) addGuest.mutate();
            }}
            className="h-9"
          />
          <Button type="button" variant="outline" disabled={newGuest.trim().length < 2 || addGuest.isPending} onClick={() => addGuest.mutate()}>
            <UserPlus aria-hidden /> Adicionar
          </Button>
        </div>
        <FormMessage error={addGuest.error} />
      </fieldset>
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
      <SubmitButton pending={save.isPending} className="justify-self-start">
        Salvar encontro
      </SubmitButton>
    </form>
  );
}
