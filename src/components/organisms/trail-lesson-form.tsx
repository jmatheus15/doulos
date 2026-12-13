"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Trash2 } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Input } from "@/components/atoms/ui/input";
import { Textarea } from "@/components/atoms/ui/textarea";
import { Field } from "@/components/molecules/field";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import type { TrailEditorDTO } from "@/types";

type Lesson = TrailEditorDTO["stages"][number]["lessons"][number];
type Saved = Lesson & { stage: string };

/** Parágrafos separados por uma linha em branco viram a lista que a API espera. */
export const toParagraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

/**
 * Adaptar uma lição da trilha ou criar uma nova (ADR 0033). Sem `lesson`, cria na etapa escolhida.
 * Lição original adaptada pode voltar ao original; lição nova pode ser apagada.
 */
export function TrailLessonForm({ lesson, stages, defaultStage }: { lesson?: Lesson; stages: { id: string; title: string }[]; defaultStage?: string }) {
  const router = useRouter();
  const [stage, setStage] = useState(defaultStage ?? stages[0].id);
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [passage, setPassage] = useState(lesson?.passage ?? "");
  const [text, setText] = useState(lesson?.text.join("\n\n") ?? "");
  const [question, setQuestion] = useState(lesson?.question ?? "");
  const body = { title, passage, text: toParagraphs(text), question };

  const save = useApiMutation(
    () => (lesson ? api<Saved>("PUT", `/api/leader/trail/lessons/${lesson.slug}`, body) : api<Saved>("POST", "/api/leader/trail/lessons", { ...body, stage })),
    { onSuccess: () => !lesson && router.push("/lider/trilha") },
  );
  const remove = useApiMutation(() => api("DELETE", `/api/leader/trail/lessons/${lesson!.slug}`), { onSuccess: () => router.push("/lider/trilha") });

  return (
    <div className="grid gap-4">
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        {!lesson && (
          <Field id="lesson-stage" label="Etapa" hint="A lição entra no fim desta etapa.">
            <select
              id="lesson-stage"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              className="h-9 rounded-lg border border-input bg-transparent px-2.5 text-base md:text-sm dark:bg-input/30"
            >
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field id="lesson-title" label="Título">
          <Input id="lesson-title" required minLength={3} maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field id="lesson-passage" label="Passagem" hint="Só a referência, por exemplo João 15:1-8. Cada um lê na versão que usa.">
          <Input id="lesson-passage" maxLength={80} value={passage} onChange={(e) => setPassage(e.target.value)} />
        </Field>
        <Field id="lesson-text" label="Texto da lição" hint="Deixe uma linha em branco entre um parágrafo e outro (até 8 parágrafos).">
          <Textarea id="lesson-text" required rows={8} value={text} onChange={(e) => setText(e.target.value)} className="font-serif" />
        </Field>
        <Field id="lesson-question" label="Pergunta para o discípulo responder">
          <Textarea id="lesson-question" required minLength={5} maxLength={300} rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} />
        </Field>
        <FormMessage error={save.error} success={save.isSuccess && lesson ? "Lição salva. O grupo já vê o texto novo." : null} />
        <SubmitButton pending={save.isPending} className="justify-self-start">
          {lesson ? "Salvar lição" : "Criar lição"}
        </SubmitButton>
      </form>

      {lesson && (lesson.custom || lesson.edited) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            remove.mutate();
          }}
          className="grid gap-2 border-t pt-4"
        >
          <SubmitButton
            variant="ghost"
            pending={remove.isPending}
            className="justify-self-start text-destructive"
            confirmText={
              lesson.custom
                ? "Apagar esta lição da trilha do grupo? As respostas que os discípulos já deram continuam guardadas."
                : "Voltar ao texto original desta lição? O que você mudou aqui se perde."
            }
          >
            {lesson.custom ? <Trash2 aria-hidden /> : <RotateCcw aria-hidden />}
            {lesson.custom ? "Apagar lição" : "Voltar ao texto original"}
          </SubmitButton>
          <FormMessage error={remove.error} />
        </form>
      )}
    </div>
  );
}
