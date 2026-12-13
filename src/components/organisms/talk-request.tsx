"use client";

import { useState } from "react";
import { MessageCircleHeart } from "lucide-react";
import { FormMessage } from "@/components/atoms/form-message";
import { SubmitButton } from "@/components/atoms/submit-button";
import { Button } from "@/components/atoms/ui/button";
import { Label } from "@/components/atoms/ui/label";
import { Textarea } from "@/components/atoms/ui/textarea";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { formatDay } from "@/lib/dates";
import type { TalkRequest as TalkRequestDTO } from "@/types";

/** "Quero conversar" (ADR 0042): um toque avisa o líder; o recado é opcional e só ele lê. */
export function TalkRequest({ request, leaderName }: { request: TalkRequestDTO | null; leaderName: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const first = leaderName.split(" ")[0];
  const ask = useApiMutation(() => api("PUT", "/api/me/talk-request", { note }), { onSuccess: () => setOpen(false) });
  const cancel = useApiMutation(() => api("DELETE", "/api/me/talk-request"));

  if (request) {
    return (
      <div role="status" className="grid gap-2 rounded-xl border border-primary/30 bg-secondary p-4">
        <p className="flex items-center gap-2 font-semibold">
          <MessageCircleHeart className="size-5 text-primary" aria-hidden /> {first} já sabe que você quer conversar
        </p>
        <p className="text-sm text-muted-foreground">
          Pedido feito em {formatDay(request.at.slice(0, 10))}. {request.note ? `Seu recado: “${request.note}”` : ""}
        </p>
        <Button variant="ghost" size="sm" className="justify-self-start" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
          Não preciso mais
        </Button>
        <FormMessage error={cancel.error} />
      </div>
    );
  }

  if (!open) {
    return (
      <Button variant="outline" className="justify-self-start" onClick={() => setOpen(true)}>
        <MessageCircleHeart aria-hidden /> Quero conversar com {first}
      </Button>
    );
  }

  return (
    <form
      className="grid gap-3 rounded-xl border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        ask.mutate();
      }}
    >
      <Label htmlFor="talk-note" className="font-semibold">
        Quer deixar um recado? (opcional)
      </Label>
      <Textarea id="talk-note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex.: pode ser depois do culto?" />
      <p className="text-xs text-muted-foreground">Só {first} lê. A notificação que ele recebe não mostra o recado.</p>
      <FormMessage error={ask.error} />
      <div className="flex gap-2">
        <SubmitButton size="sm" pending={ask.isPending} pendingText="Avisando…">
          Avisar {first}
        </SubmitButton>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
