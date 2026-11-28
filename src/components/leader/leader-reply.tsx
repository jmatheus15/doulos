"use client";

import { useActionState, useState } from "react";
import { HandHeart, MessageCircle } from "lucide-react";
import { amenAction, replyAction } from "@/actions/devotional";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { DevotionalDTO } from "@/types";

/** Ações do líder sobre uma reflexão: dizer amém e responder. */
export function LeaderReply({ devotional: d }: { devotional: DevotionalDTO }) {
  const [state, action] = useActionState(replyAction, null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(d.reply);
  const [savedState, setSavedState] = useState(state);
  if (state !== savedState) {
    setSavedState(state);
    if (state?.ok) setOpen(false);
  }

  return (
    <div className="grid gap-2">
      {d.reply && !open && (
        <p className="rounded-lg bg-secondary p-3 text-sm">
          <span className="block text-xs font-semibold text-muted-foreground">Sua resposta</span>
          {d.reply}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <form action={amenAction}>
          <input type="hidden" name="id" value={d.id} />
          <input type="hidden" name="amen" value={String(!d.amen)} />
          <SubmitButton variant="outline" size="sm" aria-pressed={d.amen} className={cn(d.amen && "border-primary bg-primary/10 text-primary")}>
            <HandHeart aria-hidden /> {d.amen ? "Amém enviado" : "Amém"}
          </SubmitButton>
        </form>
        {!open && (
          <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
            <MessageCircle aria-hidden /> {d.reply ? "Editar resposta" : "Responder"}
          </Button>
        )}
      </div>
      {open && (
        <form action={action} className="grid gap-2">
          <input type="hidden" name="id" value={d.id} />
          <Textarea
            name="reply"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            maxLength={500}
            rows={3}
            aria-label="Resposta ao discípulo"
            placeholder="Uma palavra de encorajamento…"
            autoFocus
          />
          <FormMessage state={state} />
          <div className="flex gap-2">
            <SubmitButton size="sm" pendingText="Enviando…">
              Enviar resposta
            </SubmitButton>
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
