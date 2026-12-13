"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { buttonVariants } from "@/components/atoms/ui/button";
import { Label } from "@/components/atoms/ui/label";
import { Textarea } from "@/components/atoms/ui/textarea";
import { DraftNotice } from "@/components/molecules/draft-notice";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { useDraft } from "@/hooks/use-draft";
import { api } from "@/lib/api/client";
import type { LessonDTO } from "@/types";

/** Responde a pergunta da lição para concluí-la; responder de novo edita (ADR 0028). A resposta fica no aparelho até salvar (ADR 0037). */
export function LessonForm({ lesson, draftKey }: { lesson: LessonDTO; draftKey: string }) {
  const draft = useDraft(draftKey, lesson.answer);
  const answer = draft.value;
  const save = useApiMutation(() => api<LessonDTO>("PUT", `/api/trail/lessons/${lesson.slug}`, { answer }), { onSuccess: draft.clear });
  const done = !!lesson.completedAt || save.isSuccess;

  return (
    <form
      className="grid gap-3 rounded-2xl bg-secondary p-5"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Label htmlFor="answer" className="text-base leading-snug font-semibold">
        {lesson.question}
      </Label>
      <Textarea
        id="answer"
        required
        minLength={3}
        maxLength={2000}
        rows={5}
        value={answer}
        onChange={(e) => draft.setValue(e.target.value)}
        className="bg-background font-serif text-[1.0625rem] leading-relaxed"
      />
      {draft.restored && <DraftNotice onDiscard={draft.discard} />}
      <p className="text-xs text-muted-foreground">Seu líder vê a sua resposta, para conversarem sobre ela.</p>
      <FormMessage error={save.error} success={save.isSuccess ? "Lição concluída. Que Deus continue falando com você!" : null} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={save.isPending}>{done ? "Salvar resposta" : "Concluir lição"}</SubmitButton>
        {done && lesson.next && (
          <Link href={`/discipulo/trilha/${lesson.next}`} className={buttonVariants({ variant: "outline" })}>
            Próxima lição <ArrowRight aria-hidden />
          </Link>
        )}
        {done && !lesson.next && (
          <Link href="/discipulo/trilha" className={buttonVariants({ variant: "outline" })}>
            Voltar para a trilha
          </Link>
        )}
      </div>
    </form>
  );
}
