"use client";

import { useState } from "react";
import { CalendarX2, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { NativeSelect } from "@/components/atoms/native-select";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Input } from "@/components/atoms/ui/input";
import { Field } from "@/components/molecules/field";
import { meetingWhen } from "@/components/molecules/meeting-card";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";
import { api } from "@/lib/api/client";
import { WEEKDAY_NAMES } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { ScheduleItem, UpcomingMeeting } from "@/types";

/** "Todo sábado", "Toda quarta". */
export const everyWeekday = (n: number) => `${n === 0 || n === 6 ? "Todo" : "Toda"} ${WEEKDAY_NAMES[n].toLowerCase()}`;

/**
 * Encontros fixos da semana (ADR 0049): o líder cadastra uma vez e o app mostra sempre o próximo.
 * Abaixo, os dias das próximas 2 semanas, onde dá para avisar que numa semana não vai ter.
 */
export function ScheduleEditor({ schedule, upcoming }: { schedule: ScheduleItem[]; upcoming: UpcomingMeeting[] }) {
  const [editing, setEditing] = useState<string | null>(schedule.length ? null : "new");
  const taken = schedule.map((s) => s.weekday);
  const fixed = upcoming.filter((u) => u.scheduleId);

  return (
    <div className="grid gap-4">
      {schedule.length > 0 && (
        <ul className="grid gap-2">
          {schedule.map((s) =>
            editing === s.id ? (
              <li key={s.id} className="rounded-xl border bg-card p-4">
                <ScheduleForm item={s} taken={taken} onDone={() => setEditing(null)} cancelable />
              </li>
            ) : (
              <ScheduleRow key={s.id} item={s} onEdit={() => setEditing(s.id)} />
            ),
          )}
        </ul>
      )}

      {editing === "new" ? (
        <div className="rounded-xl border bg-card p-4">
          <ScheduleForm taken={taken} onDone={() => setEditing(null)} cancelable={schedule.length > 0} />
        </div>
      ) : (
        taken.length < WEEKDAY_NAMES.length && (
          <Button type="button" variant="outline" className="justify-self-start" onClick={() => setEditing("new")}>
            <Plus aria-hidden /> Novo encontro fixo
          </Button>
        )
      )}

      {fixed.length > 0 && (
        <div className="grid gap-2">
          <h3 className="font-semibold">Próximas datas</h3>
          <p className="text-sm text-muted-foreground">Feriado ou viagem? Avise que numa semana não vai ter. O grupo deixa de ver aquela data.</p>
          <ul className="grid gap-2">
            {fixed.map((u) => (
              <UpcomingDay key={`${u.scheduleId}-${u.date}`} day={u} />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ScheduleRow({ item, onEdit }: { item: ScheduleItem; onEdit: () => void }) {
  const { removing, remove } = useUndoableDelete(`/api/leader/schedule/${item.id}`, "Encontro fixo tirado.");
  if (removing) return null;
  const name = item.title || "Encontro do grupo";
  return (
    <li className="flex items-start justify-between gap-3 rounded-xl border bg-card p-4">
      <div className="grid min-w-0 gap-0.5">
        <p className="font-semibold wrap-anywhere">{name}</p>
        <p className="text-sm">
          {everyWeekday(item.weekday)}, às {item.time}
        </p>
        <p className="text-sm text-muted-foreground wrap-anywhere">{item.place}</p>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button type="button" variant="ghost" size="icon" onClick={onEdit} aria-label={`Editar ${name}`}>
          <Pencil aria-hidden />
        </Button>
        <Button type="button" variant="ghost" size="icon" onClick={remove} aria-label={`Tirar ${name}`}>
          <Trash2 aria-hidden />
        </Button>
      </div>
    </li>
  );
}

function ScheduleForm({ item, taken, onDone, cancelable }: { item?: ScheduleItem; taken: number[]; onDone: () => void; cancelable?: boolean }) {
  const free = (d: number) => d === item?.weekday || !taken.includes(d);
  const [title, setTitle] = useState(item?.title ?? "");
  const [weekday, setWeekday] = useState(item?.weekday ?? [6, 5, 4, 3, 2, 1, 0].find(free) ?? 6); // sábado, se estiver livre
  const [time, setTime] = useState(item?.time ?? "19:30");
  const [place, setPlace] = useState(item?.place ?? "");
  const body = { title, weekday, time, place };
  const save = useApiMutation(() => (item ? api("PUT", `/api/leader/schedule/${item.id}`, body) : api("POST", "/api/leader/schedule", body)), { onSuccess: onDone });
  const id = item?.id ?? "new";

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Field id={`schedule-title-${id}`} label="Nome (opcional)">
        <Input id={`schedule-title-${id}`} maxLength={40} placeholder="Ex.: Célula, Oração" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field id={`schedule-weekday-${id}`} label="Dia da semana">
          <NativeSelect id={`schedule-weekday-${id}`} value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
            {WEEKDAY_NAMES.map((name, d) => (
              <option key={d} value={d} disabled={!free(d)}>
                {name}
                {free(d) ? "" : " (já tem)"}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id={`schedule-time-${id}`} label="Horário">
          <Input id={`schedule-time-${id}`} type="time" required value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
      </div>
      <Field id={`schedule-place-${id}`} label="Local">
        <Input id={`schedule-place-${id}`} required minLength={2} maxLength={120} placeholder="Ex.: Casa do Pr. Marcos" value={place} onChange={(e) => setPlace(e.target.value)} />
      </Field>
      <FormMessage error={save.error} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={save.isPending}>{item ? "Salvar mudanças" : "Salvar encontro fixo"}</SubmitButton>
        {cancelable && (
          <Button type="button" variant="ghost" onClick={onDone}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}

function UpcomingDay({ day }: { day: UpcomingMeeting }) {
  const toggle = useApiMutation(() => api("PUT", `/api/leader/schedule/${day.scheduleId}/skips`, { date: day.date, skipped: !day.skipped }));
  return (
    <li className={cn("flex flex-wrap items-center justify-between gap-2 rounded-lg p-3", day.skipped ? "bg-muted" : "bg-secondary")}>
      <div className="min-w-0">
        <p className={cn("text-sm font-medium", day.skipped && "text-muted-foreground line-through")}>{meetingWhen(day)}</p>
        <p className="text-xs text-muted-foreground wrap-anywhere">
          {day.skipped ? "Não vai ter" : (day.title ?? "Encontro do grupo")}
        </p>
      </div>
      <Button type="button" size="sm" variant={day.skipped ? "outline" : "ghost"} disabled={toggle.isPending} onClick={() => toggle.mutate()}>
        {day.skipped ? <RotateCcw aria-hidden /> : <CalendarX2 aria-hidden />}
        {day.skipped ? "Vai ter sim" : "Não vai ter"}
      </Button>
      {toggle.error && (
        <p role="alert" className="w-full text-sm font-medium text-destructive">
          {toggle.error.message}
        </p>
      )}
    </li>
  );
}
