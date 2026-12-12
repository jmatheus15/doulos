"use client";

import { useState } from "react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Input } from "@/components/atoms/ui/input";
import { Textarea } from "@/components/atoms/ui/textarea";
import { Field } from "@/components/molecules/field";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { BOOK_NAMES, BOOKS, type Book } from "@/lib/bible";
import { cn } from "@/lib/utils";
import type { GroupReading } from "@/types";

type Mode = "passage" | "book";

/** O líder define a leitura do grupo: uma passagem ou um livro inteiro, um capítulo por dia (ADR 0021 e 0029). */
export function ReadingForm({ reading }: { reading: GroupReading | null }) {
  const [mode, setMode] = useState<Mode>(reading?.plan ? "book" : "passage");
  const [passage, setPassage] = useState(reading && !reading.plan ? reading.passage : "");
  const [book, setBook] = useState<Book>((reading?.plan?.book as Book) ?? "João");
  const [note, setNote] = useState(reading?.note ?? "");
  const save = useApiMutation(() => api<GroupReading>("PUT", "/api/leader/reading", mode === "book" ? { book, note } : { passage, note }));
  const clear = useApiMutation(() => api("DELETE", "/api/leader/reading"), {
    onSuccess: () => {
      setPassage("");
      setNote("");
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
      {reading?.plan && (
        <p role="status" className="rounded-lg bg-secondary p-3 text-sm">
          Hoje é o <strong className="font-semibold">dia {reading.plan.day} de {reading.plan.total}</strong>: {reading.passage}.
        </p>
      )}
      <div role="radiogroup" aria-label="Tipo de leitura" className="flex gap-1 rounded-lg bg-muted p-1">
        {(
          [
            ["passage", "Uma passagem"],
            ["book", "Um livro, um capítulo por dia"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={mode === value}
            onClick={() => setMode(value)}
            className={cn(
              "flex-1 rounded-md px-3 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring",
              mode === value ? "bg-background font-semibold shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "passage" ? (
        <Field id="reading-passage" label="Passagem">
          <Input id="reading-passage" required minLength={2} maxLength={120} placeholder="Ex.: Evangelho de João" value={passage} onChange={(e) => setPassage(e.target.value)} />
        </Field>
      ) : (
        <Field id="reading-book" label="Livro" hint={`${BOOKS[book]} ${BOOKS[book] === 1 ? "dia" : "dias"}, começando hoje.`}>
          <select
            id="reading-book"
            value={book}
            onChange={(e) => setBook(e.target.value as Book)}
            className="h-9 rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
          >
            {BOOK_NAMES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field id="reading-note" label="Recado para o grupo (opcional)">
        <Textarea id="reading-note" rows={2} maxLength={300} placeholder="Ex.: no sábado conversamos sobre o que mais marcou." value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <FormMessage error={save.error ?? clear.error} success={save.isSuccess ? "Leitura salva. O grupo já vê na tela de hoje." : clear.isSuccess ? "Leitura retirada." : null} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={save.isPending}>Salvar leitura</SubmitButton>
        {reading && (
          <Button type="button" variant="ghost" disabled={clear.isPending} onClick={() => clear.mutate()}>
            Tirar leitura
          </Button>
        )}
      </div>
    </form>
  );
}
