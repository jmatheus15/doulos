import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { buttonVariants } from "@/components/atoms/ui/button";
import { sinceLabel } from "@/lib/dates";
import type { WeeklySummary } from "@/types";

/** Mensagem pronta; o líder escolhe o contato no WhatsApp (o app não guarda telefones, ADR 0025). */
export const whatsappLink = (name: string) =>
  `https://wa.me/?text=${encodeURIComponent(`Oi, ${name.split(" ")[0]}! Senti sua falta no devocional esses dias. Como você está? Posso orar por algo?`)}`;

/** Quem está há 3 dias ou mais sem devocional, com atalho para a página e para o WhatsApp. */
export function AttentionList({ missing }: { missing: WeeklySummary["missing"] }) {
  if (missing.length === 0) {
    return <p className="rounded-xl bg-leaf-soft p-4 text-sm">Ninguém sumido: todos fizeram o devocional nos últimos 3 dias.</p>;
  }
  return (
    <ul className="divide-y overflow-hidden rounded-xl border border-flame/40 bg-flame-soft/40">
      {missing.map((m) => (
        <li key={m.id} className="flex items-center gap-3 p-4">
          <Link href={`/lider/discipulos/${m.id}`} className="min-w-0 flex-1 rounded-sm focus-visible:outline-2 focus-visible:outline-ring">
            <span className="block truncate font-semibold">{m.name}</span>
            <span className="block text-sm text-muted-foreground">
              {m.lastDate ? `Último devocional ${sinceLabel(m.lastDate)}` : "Nunca registrou um devocional"}
            </span>
          </Link>
          <a
            href={whatsappLink(m.name)}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", size: "sm" })}
            aria-label={`Mandar mensagem para ${m.name} no WhatsApp`}
          >
            <MessageCircle aria-hidden /> Mensagem
          </a>
        </li>
      ))}
    </ul>
  );
}
