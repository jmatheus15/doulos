"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { buttonVariants } from "@/components/atoms/ui/button";
import { Label } from "@/components/atoms/ui/label";
import { Textarea } from "@/components/atoms/ui/textarea";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import type { LessonDTO } from "@/types";

/** Responde a pergunta da lição para concluí-la; responder de novo edita (ADR 0028). */
export function LessonForm({ lesson }: { lesson: LessonDTO }) {
  const [answer, setAnswer] = useState(lesson.answer);
  const save = useApiMutation(() => api<LessonDTO>("PUT", `/api/trail/lessons/${lesson.slug}`, { answer }));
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
        onChange={(e) => setAnswer(e.target.value)}
        className="bg-background font-serif text-[17px] leading-relaxed"
      />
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
