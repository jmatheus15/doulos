"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Input } from "@/components/atoms/ui/input";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { dayKey } from "@/lib/dates";
import { JOURNEY_STEPS } from "@/lib/journey";
import { cn } from "@/lib/utils";

/** Etapas da jornada do discípulo com a data (ADR 0044). Data vazia tira a etapa. */
export function JourneyEditor({ discipleId, journey }: { discipleId: string; journey: { step: string; date: string }[] }) {
  return (
    <ol className="grid gap-2">
      {JOURNEY_STEPS.map((s) => (
        <JourneyStep key={s.id} discipleId={discipleId} step={s.id} label={s.label} saved={journey.find((j) => j.step === s.id)?.date ?? ""} />
      ))}
    </ol>
  );
}

function JourneyStep({ discipleId, step, label, saved }: { discipleId: string; step: string; label: string; saved: string }) {
  const [date, setDate] = useState(saved);
  const save = useApiMutation(() => api("PUT", `/api/leader/disciples/${discipleId}/journey`, { step, date }));
  const id = `journey-${step}`;
  return (
    <li>
      <form
        className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-3"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full", saved ? "bg-leaf text-white" : "border-2 border-dashed border-input")} aria-hidden>
          {saved && <Check className="size-3.5" />}
        </span>
        <label htmlFor={id} className="min-w-40 flex-1 text-sm font-medium">
          {label}
        </label>
        <Input id={id} type="date" max={dayKey()} value={date} onChange={(e) => setDate(e.target.value)} className="w-40" />
        {date !== saved && (
          <SubmitButton size="sm" pending={save.isPending}>
            {date ? "Salvar" : "Tirar"}
          </SubmitButton>
        )}
        <div className="basis-full empty:hidden">
          <FormMessage error={save.error} />
        </div>
      </form>
    </li>
  );
}
