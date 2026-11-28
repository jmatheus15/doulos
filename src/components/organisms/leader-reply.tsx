"use client";

import { useState } from "react";
import { HandHeart, MessageCircle } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Textarea } from "@/components/atoms/ui/textarea";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { DevotionalDTO } from "@/types";

/** Ações do líder sobre uma reflexão: dizer amém e responder. */
export function LeaderReply({ devotional: d }: { devotional: DevotionalDTO }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(d.reply);
  const reply = useApiMutation(() => api<DevotionalDTO>("PUT", `/api/devotionals/${d.id}/reply`, { reply: text }), { onSuccess: () => setOpen(false) });
  const amen = useApiMutation(() => api<DevotionalDTO>("PUT", `/api/devotionals/${d.id}/amen`, { amen: !d.amen }));

  return (
    <div className="grid gap-2">
      {d.reply && !open && (
        <p className="rounded-lg bg-secondary p-3 text-sm">
          <span className="block text-xs font-semibold text-muted-foreground">Sua resposta</span>
          {d.reply}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            amen.mutate();
          }}
        >
          <SubmitButton variant="outline" size="sm" pending={amen.isPending} aria-pressed={d.amen} className={cn(d.amen && "border-primary bg-primary/10 text-primary")}>
            <HandHeart aria-hidden /> {d.amen ? "Amém enviado" : "Amém"}
          </SubmitButton>
        </form>
        {!open && (
          <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
            <MessageCircle aria-hidden /> {d.reply ? "Editar resposta" : "Responder"}
          </Button>
        )}
      </div>
      <FormMessage error={amen.error} />
      {open && (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            reply.mutate();
          }}
        >
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            maxLength={500}
            rows={3}
            aria-label="Resposta ao discípulo"
            placeholder="Uma palavra de encorajamento…"
            autoFocus
          />
          <FormMessage error={reply.error} />
          <div className="flex gap-2">
            <SubmitButton size="sm" pending={reply.isPending} pendingText="Enviando…">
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
