"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarPlus, NotebookPen, Trash2 } from "lucide-react";
import { Avatar } from "@/components/atoms/avatar";
import { EmptyState } from "@/components/atoms/empty-state";
import { FormMessage } from "@/components/atoms/form-message";
import { NativeSelect } from "@/components/atoms/native-select";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Input } from "@/components/atoms/ui/input";
import { Textarea } from "@/components/atoms/ui/textarea";
import { Field } from "@/components/molecules/field";
import { visitWhen } from "@/components/molecules/meeting-card";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";
import { api } from "@/lib/api/client";
import { addDays, dayKey, formatDay, sinceLabel } from "@/lib/dates";
import { useToast } from "@/store/toast";
import type { VisitDTO, VisitsPanel } from "@/types";

export const VISITS_PAGE = 5;

/**
 * Visitas às casas (ADR 0050): marcar uma visita (data futura vai para a agenda; hoje ou antes, conta como feita),
 * a agenda, quem está há mais tempo sem visita e as últimas feitas.
 */
export function VisitsPlanner({ panel, preselect }: { panel: VisitsPanel; preselect?: string }) {
  const valid = panel.disciples.some((d) => d.id === preselect);
  const [disciple, setDisciple] = useState(valid ? preselect! : (panel.disciples[0]?.id ?? ""));

  if (panel.disciples.length === 0) return <EmptyState>Quando alguém entrar no grupo, você poderá marcar visitas aqui.</EmptyState>;

  const pick = (id: string) => {
    setDisciple(id);
    const date = document.getElementById("visit-date");
    date?.scrollIntoView({ behavior: "smooth", block: "center" });
    date?.focus({ preventScroll: true });
  };

  return (
    <div className="grid gap-8">
      <div className="rounded-xl border bg-card p-4">
        <VisitForm disciples={panel.disciples} disciple={disciple} setDisciple={setDisciple} />
      </div>

      <div className="grid gap-3">
        <h3 className="font-semibold">Agenda</h3>
        {panel.upcoming.length === 0 ? <EmptyState>Nenhuma visita marcada.</EmptyState> : <VisitItems visits={panel.upcoming} />}
      </div>

      <div className="grid gap-3">
        <h3 className="font-semibold">Há mais tempo sem visita</h3>
        <Paged
          items={panel.disciples}
          render={(d) => (
            <li key={d.id} className="flex items-center gap-3 rounded-xl border bg-card p-3">
              <Avatar name={d.name} className="size-9" />
              <div className="grid min-w-0 flex-1">
                <Link href={`/lider/discipulos/${d.id}`} className="truncate font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                  {d.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {d.lastVisit ? `Última visita ${sinceLabel(d.lastVisit)}` : "Ainda não recebeu visita"}
                  {d.nextVisit && `. Marcada para ${formatDay(d.nextVisit)}`}
                </p>
              </div>
              {!d.nextVisit && (
                <Button type="button" size="sm" variant="outline" onClick={() => pick(d.id)} aria-label={`Marcar visita para ${d.name}`}>
                  <CalendarPlus aria-hidden /> Marcar
                </Button>
              )}
            </li>
          )}
        />
      </div>

      {panel.recent.length > 0 && (
        <div className="grid gap-3">
          <h3 className="font-semibold">Últimas visitas</h3>
          <VisitItems visits={panel.recent} />
        </div>
      )}
    </div>
  );
}

function VisitForm({ disciples, disciple, setDisciple }: { disciples: VisitsPanel["disciples"]; disciple: string; setDisciple: (id: string) => void }) {
  const today = dayKey();
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const show = useToast((s) => s.show);
  const future = date > today;
  const add = useApiMutation(() => api<VisitDTO>("POST", "/api/leader/visits", { disciple, date, time, note }), {
    onSuccess: (v) => {
      show({ message: v.date > today ? `Visita a ${v.name.split(" ")[0]} na agenda.` : `Visita a ${v.name.split(" ")[0]} registrada.` });
      setTime("");
      setNote("");
    },
  });

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <Field id="visit-disciple" label="Quem">
        <NativeSelect id="visit-disciple" required value={disciple} onChange={(e) => setDisciple(e.target.value)}>
          {disciples.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id="visit-date" label="Dia">
          <Input id="visit-date" type="date" required min={addDays(today, -365)} max={addDays(today, 365)} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field id="visit-time" label="Horário (opcional)">
          <Input id="visit-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
      </div>
      <Field id="visit-note" label={future ? "Lembrete (opcional)" : "O que conversaram (opcional)"} hint="Só você vê.">
        <Textarea id="visit-note" rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <FormMessage error={add.error} />
      <SubmitButton pending={add.isPending} className="justify-self-start">
        {future ? "Agendar visita" : "Registrar visita"}
      </SubmitButton>
    </form>
  );
}

function VisitItems({ visits }: { visits: VisitDTO[] }) {
  return <Paged items={visits} render={(v) => <VisitItem key={v.id} visit={v} />} />;
}

/** Lista longa mostra poucos por vez (ADR 0048). */
function Paged<T>({ items, render }: { items: T[]; render: (item: T) => React.ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, VISITS_PAGE);
  return (
    <>
      <ul className="grid gap-2">{visible.map(render)}</ul>
      {visible.length < items.length && (
        <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setExpanded(true)}>
          Mostrar mais {items.length - visible.length}
        </Button>
      )}
    </>
  );
}

function VisitItem({ visit: v }: { visit: VisitDTO }) {
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState(v.note);
  const { removing, remove } = useUndoableDelete(`/api/leader/visits/${v.id}`, "Visita apagada.");
  const save = useApiMutation(() => api("PATCH", `/api/leader/visits/${v.id}`, { note }), { onSuccess: () => setWriting(false) });
  if (removing) return null;

  return (
    <li className="grid gap-2 rounded-xl bg-muted p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{visitWhen(v)}</p>
          <Link href={`/lider/discipulos/${v.discipleId}`} className="font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            {v.name}
          </Link>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button type="button" variant="ghost" size="icon" onClick={() => setWriting((w) => !w)} aria-label={`Anotar sobre a visita a ${v.name}`} aria-expanded={writing}>
            <NotebookPen aria-hidden />
          </Button>
          <Button type="button" variant="ghost" size="icon" onClick={remove} aria-label={`Apagar a visita a ${v.name}`}>
            <Trash2 aria-hidden />
          </Button>
        </div>
      </div>
      {writing ? (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <label htmlFor={`visit-note-${v.id}`} className="sr-only">
            Anotação da visita
          </label>
          <Textarea id={`visit-note-${v.id}`} rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
          <FormMessage error={save.error} />
          <SubmitButton size="sm" pending={save.isPending} className="justify-self-start">
            Salvar anotação
          </SubmitButton>
        </form>
      ) : (
        v.note && <p className="text-sm whitespace-pre-line wrap-anywhere">{v.note}</p>
      )}
    </li>
  );
}
