import { Cake, MessageCircle } from "lucide-react";
import { buttonVariants } from "@/components/atoms/ui/button";
import { whatsappLink } from "@/lib/care";
import { formatDay } from "@/lib/dates";
import type { Birthday } from "@/types";

/** Aniversários dos próximos dias (ADR 0043), com a mensagem de parabéns pronta no WhatsApp. */
export function Birthdays({ items }: { items: Birthday[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="grid gap-2">
      {items.map((b) => (
        <li key={b.id} className="flex items-center gap-3 rounded-xl border bg-card p-3">
          <Cake className="size-5 shrink-0 text-flame-ink" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{b.name}</p>
            <p className="text-sm text-muted-foreground">{b.inDays === 0 ? "Hoje!" : b.inDays === 1 ? "Amanhã" : formatDay(b.date)}</p>
          </div>
          <a
            href={whatsappLink(b.name, "birthday")}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: b.inDays === 0 ? "default" : "outline", size: "sm" })}
            aria-label={`Mandar parabéns para ${b.name} no WhatsApp`}
          >
            <MessageCircle aria-hidden /> Parabéns
          </a>
        </li>
      ))}
    </ul>
  );
}
