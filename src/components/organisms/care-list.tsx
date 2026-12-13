"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, MessageCircle } from "lucide-react";
import { Avatar } from "@/components/atoms/avatar";
import { Button, buttonVariants } from "@/components/atoms/ui/button";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { reasonText, whatsappLink } from "@/lib/care";
import { useToast } from "@/store/toast";
import type { CareAlert } from "@/types";

/** Quem precisa de cuidado e por quê (ADR 0042), com a mensagem de WhatsApp certa para o motivo principal. */
export const CARE_PAGE = 5;

export function CareList({ alerts }: { alerts: CareAlert[] }) {
  // Grupo grande: os 5 mais urgentes primeiro, para a caixa de respostas não ficar lá embaixo (teste de UX, ADR 0048)
  const [expanded, setExpanded] = useState(false);
  if (alerts.length === 0) {
    return <p className="rounded-xl bg-leaf-soft p-4 text-sm">Ninguém precisa de atenção agora. Todos estão em dia.</p>;
  }
  const visible = expanded ? alerts : alerts.slice(0, CARE_PAGE);
  return (
    <div className="grid gap-3">
      <ul className="grid gap-3">
        {visible.map((a) => (
          <CareItem key={a.id} alert={a} />
        ))}
      </ul>
      {visible.length < alerts.length && (
        <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setExpanded(true)}>
          Mostrar mais {alerts.length - visible.length}
        </Button>
      )}
    </div>
  );
}

function CareItem({ alert: a }: { alert: CareAlert }) {
  const main = a.reasons[0];
  const show = useToast((s) => s.show);
  const resolve = useApiMutation(() => api("DELETE", `/api/leader/disciples/${a.id}/talk-request`), {
    onSuccess: () => show({ message: `Pedido de conversa de ${a.name.split(" ")[0]} resolvido.` }),
  });

  return (
    <li className={main.kind === "talk" ? "grid gap-3 rounded-xl border-2 border-primary/40 bg-card p-4" : "grid gap-3 rounded-xl border bg-card p-4"}>
      <div className="flex items-start gap-3">
        <Avatar name={a.name} />
        <div className="grid min-w-0 flex-1 gap-1">
          <Link href={`/lider/discipulos/${a.id}`} className="truncate font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
            {a.name}
          </Link>
          <ul className="grid gap-0.5 text-sm text-muted-foreground">
            {a.reasons.map((r) => (
              <li key={r.kind} className={r.kind === "talk" ? "font-medium text-foreground" : undefined}>
                {reasonText(r).text}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <a
          href={whatsappLink(a.name, main.kind)}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: "outline", size: "sm" })}
          aria-label={`Mandar mensagem para ${a.name} no WhatsApp`}
        >
          <MessageCircle aria-hidden /> Mensagem
        </a>
        {main.kind === "talk" && (
          <Button type="button" size="sm" variant="secondary" disabled={resolve.isPending} onClick={() => resolve.mutate()}>
            <Check aria-hidden /> Já conversamos
          </Button>
        )}
      </div>
      {resolve.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {resolve.error.message}
        </p>
      )}
    </li>
  );
}
