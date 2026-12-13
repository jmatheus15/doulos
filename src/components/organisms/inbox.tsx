"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, CheckCheck, Eye, HandHeart, Route } from "lucide-react";
import { Avatar } from "@/components/atoms/avatar";
import { Button } from "@/components/atoms/ui/button";
import { LeaderReply } from "@/components/organisms/leader-reply";
import { PrayingButton } from "@/components/organisms/praying-button";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { api } from "@/lib/api/client";
import { formatDay } from "@/lib/dates";
import type { InboxItem } from "@/types";

const KIND = {
  devotional: { label: "Reflexão", Icon: BookOpen },
  prayer: { label: "Pedido de oração", Icon: HandHeart },
  lesson: { label: "Lição da trilha", Icon: Route },
};

/**
 * Caixa "Para responder" (ADR 0041): o que chegou e o líder ainda não viu, respondendo ali mesmo.
 * Responder, dizer amém, destacar ou orar já tira o item; "Visto" tira sem responder.
 */
export const INBOX_PAGE = 8;

export function Inbox({ items }: { items: InboxItem[] }) {
  const [expanded, setExpanded] = useState(false);
  const all = useApiMutation(() => api("PUT", "/api/leader/inbox/seen", { all: true }));
  // Poucos de cada vez: uma caixa cheia assusta; o resto aparece com um toque
  const visible = expanded ? items : items.slice(0, INBOX_PAGE);
  if (items.length === 0) {
    return <p className="rounded-xl bg-leaf-soft p-4 text-sm">Nada novo para responder. Tudo em dia!</p>;
  }
  return (
    <div className="grid gap-3">
      <ul className="grid gap-3">
        {visible.map((item) => (
          <InboxCard key={`${item.kind}-${item.id}`} item={item} />
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        {visible.length < items.length && (
          <Button variant="outline" size="sm" onClick={() => setExpanded(true)}>
            Mostrar mais {items.length - visible.length}
          </Button>
        )}
        {items.length > 1 && (
          <Button variant="ghost" size="sm" disabled={all.isPending} onClick={() => all.mutate()}>
            <CheckCheck aria-hidden /> Marcar tudo como visto
          </Button>
        )}
      </div>
      {all.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {all.error.message}
        </p>
      )}
    </div>
  );
}

function InboxCard({ item }: { item: InboxItem }) {
  const seen = useApiMutation(() => api("PUT", "/api/leader/inbox/seen", { kind: item.kind, id: item.id }));
  const { label, Icon } = KIND[item.kind];

  return (
    <li className="grid gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-3">
        <Avatar name={item.discipleName} className="size-8 text-xs" />
        <div className="min-w-0 flex-1">
          <Link href={`/lider/discipulos/${item.discipleId}`} className="block truncate font-semibold underline-offset-4 hover:underline">
            {item.discipleName}
          </Link>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Icon className="size-3.5" aria-hidden /> {label}
            {item.kind === "devotional" && `, ${formatDay(item.date)}`}
            {item.kind === "devotional" && item.passage && `, ${item.passage}`}
          </p>
        </div>
        <Button variant="ghost" size="sm" disabled={seen.isPending} onClick={() => seen.mutate()} aria-label={`Marcar ${label.toLowerCase()} de ${item.discipleName} como visto`}>
          <Eye aria-hidden /> Visto
        </Button>
      </div>

      {item.kind === "devotional" && (
        <>
          <p className="font-serif text-[1.0625rem] leading-relaxed whitespace-pre-line wrap-anywhere">{item.reflection}</p>
          <LeaderReply devotional={{ id: item.id, date: item.date, passage: item.passage, reflection: item.reflection, private: false, reply: "", amen: false, highlight: item.highlight }} />
        </>
      )}

      {item.kind === "prayer" && (
        <>
          <p className={item.answered ? "text-muted-foreground line-through decoration-leaf/60" : undefined}>{item.text}</p>
          {item.update && !item.answered && (
            <p className="rounded-lg bg-secondary p-3 text-sm">
              <span className="block text-xs font-semibold text-muted-foreground">Atualização</span>
              {item.update}
            </p>
          )}
          {item.answered ? (
            <p className="font-semibold text-leaf">Deus respondeu 🙌</p>
          ) : (
            <PrayingButton prayer={item} />
          )}
        </>
      )}

      {item.kind === "lesson" && (
        <>
          <p className="text-sm font-medium">Concluiu “{item.title}”</p>
          <p className="font-serif text-[1.0625rem] leading-relaxed whitespace-pre-line wrap-anywhere">{item.answer}</p>
        </>
      )}

      {seen.error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {seen.error.message}
        </p>
      )}
    </li>
  );
}
