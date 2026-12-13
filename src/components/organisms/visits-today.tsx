import Link from "next/link";
import { House } from "lucide-react";
import { buttonVariants } from "@/components/atoms/ui/button";
import { visitWhen } from "@/components/molecules/meeting-card";
import { VisitorCard } from "@/components/organisms/visitor-list";
import type { VisitDTO, VisitorDTO } from "@/types";

/** No painel Hoje (ADR 0050): visitas marcadas para os próximos 7 dias e visitantes que ainda esperam uma palavra. */
export function VisitsToday({ visits, visitors }: { visits: VisitDTO[]; visitors: VisitorDTO[] }) {
  return (
    <div className="grid gap-3">
      {visits.length > 0 && (
        <ul className="grid gap-2">
          {visits.map((v) => (
            <li key={v.id} className="flex items-center gap-3 rounded-xl bg-secondary p-3">
              <House className="size-5 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{visitWhen(v)}</p>
                <Link href={`/lider/discipulos/${v.discipleId}`} className="font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                  Visita a {v.name}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
      {visitors.length > 0 && (
        <ul className="grid gap-3">
          {visitors.slice(0, 3).map((v) => (
            <VisitorCard key={v.id} visitor={v} compact />
          ))}
        </ul>
      )}
      <Link href="/lider/visitas" className={buttonVariants({ variant: "outline", size: "sm" }) + " justify-self-start"}>
        {visitors.length > 3 ? `Ver todos os ${visitors.length} visitantes` : "Abrir visitas"}
      </Link>
    </div>
  );
}
