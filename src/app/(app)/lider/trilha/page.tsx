import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { Badge } from "@/components/atoms/ui/badge";
import { buttonVariants } from "@/components/atoms/ui/button";
import { SectionHeader } from "@/components/molecules/section-header";
import { requireUser } from "@/lib/session";
import { getTrailEditor } from "@/lib/services/trail";

export const metadata: Metadata = { title: "Trilha do grupo" };

/** O líder vê a trilha do grupo e escolhe uma lição para adaptar, ou cria uma nova (ADR 0033). */
export default async function LeaderTrailPage() {
  const user = await requireUser("leader");
  const { stages } = await getTrailEditor(user.id);
  const total = stages.reduce((n, s) => n + s.lessons.length, 0);

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-10">
      <SectionHeader
        level={1}
        title="Trilha do grupo"
        description={`${total} lições. Adapte o texto e as perguntas ao seu grupo ou crie lições novas. As mudanças valem só para o seu grupo.`}
      />
      {stages.map((s, i) => (
        <section key={s.id} className="grid gap-3" aria-labelledby={`etapa-${s.id}`}>
          <div>
            <p className="text-sm text-muted-foreground">Etapa {i + 1}</p>
            <h2 id={`etapa-${s.id}`} className="text-xl font-bold tracking-tight">
              {s.title}
            </h2>
          </div>
          <ol className="divide-y overflow-hidden rounded-xl border bg-card">
            {s.lessons.map((l) => (
              <li key={l.slug}>
                <Link href={`/lider/trilha/${l.slug}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/60 focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{l.title}</span>
                      {l.custom && <Badge>Nova</Badge>}
                      {l.edited && <Badge variant="secondary">Adaptada</Badge>}
                    </span>
                    {l.passage && <span className="block text-sm text-muted-foreground">{l.passage}</span>}
                  </span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                  <span className="sr-only">Editar</span>
                </Link>
              </li>
            ))}
          </ol>
          <Link href={`/lider/trilha/nova?etapa=${s.id}`} className={buttonVariants({ variant: "ghost", className: "justify-self-start" })}>
            <Plus aria-hidden /> Nova lição em {s.title}
          </Link>
        </section>
      ))}
    </div>
  );
}
