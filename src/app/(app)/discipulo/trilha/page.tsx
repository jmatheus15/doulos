import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { JourneySteps } from "@/components/molecules/journey-steps";
import { Section, SectionHeader } from "@/components/molecules/section-header";
import { requireUser } from "@/lib/session";
import { getTrail } from "@/lib/services/trail";
import { getAccount } from "@/lib/services/users";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Trilha" };

/** Trilha de discipulado: progresso, a próxima lição sugerida e todas as etapas (ADR 0028). */
export default async function TrailPage() {
  const user = await requireUser("disciple");
  const [trail, { journey }] = await Promise.all([getTrail(user.id), getAccount(user.id)]);
  // a próxima pode ser uma lição nova do líder (ADR 0033): vem da trilha do grupo, não da original
  const nextStage = trail.stages.find((s) => s.lessons.some((l) => l.slug === trail.next));
  const next = nextStage && { ...nextStage.lessons.find((l) => l.slug === trail.next)!, stage: nextStage };

  return (
    <>
      <section className="grid gap-4">
        <SectionHeader level={1} title="Trilha de discipulado" description="Um passo de cada vez: leia a passagem, medite no texto e responda a pergunta." />
        <div className="grid gap-2">
          <div className="flex h-2 overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${trail.done} de ${trail.total} lições concluídas`}>
            <div className="bg-leaf" style={{ width: `${(trail.done / trail.total) * 100}%` }} />
          </div>
          <p className="text-sm text-muted-foreground">
            <strong className="font-semibold text-foreground">{trail.done}</strong> de {trail.total} lições concluídas
          </p>
        </div>
        {next ? (
          <Link
            href={`/discipulo/trilha/${next.slug}`}
            className="flex items-center gap-3 rounded-2xl bg-primary p-4 text-primary-foreground transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm opacity-80">{trail.done === 0 ? "Comece por aqui" : "Continue de onde parou"}</span>
              <span className="block truncate text-lg font-semibold">{next.title}</span>
              <span className="block text-sm opacity-80">
                {[next.stage.title, next.passage].filter(Boolean).join(", ")}
              </span>
            </span>
            <ArrowRight aria-hidden />
          </Link>
        ) : (
          <p role="status" className="rounded-2xl bg-leaf-soft p-4">
            Você concluiu a trilha inteira. Glória a Deus! Converse com seu líder sobre o próximo passo.
          </p>
        )}
      </section>

      {/* A jornada que o líder marca (ADR 0054): a trilha ensina, a jornada mostra os passos dados */}
      <Section id="jornada" title="Sua jornada" description="Os passos da sua caminhada, marcados pelo seu líder.">
        <JourneySteps journey={journey} />
      </Section>

      {trail.stages.map((s, i) => (
        <section key={s.id} className="grid gap-3" aria-labelledby={`etapa-${s.id}`}>
          <div>
            <p className="text-sm text-muted-foreground">
              Etapa {i + 1}, {s.done} de {s.lessons.length}
            </p>
            <h2 id={`etapa-${s.id}`} className="text-xl font-bold tracking-tight">
              {s.title}
            </h2>
            <p className="text-sm text-muted-foreground">{s.description}</p>
          </div>
          <ol className="divide-y overflow-hidden rounded-xl border bg-card">
            {s.lessons.map((l) => (
              <li key={l.slug}>
                <Link href={`/discipulo/trilha/${l.slug}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/60 focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                  <span
                    className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", l.done ? "bg-leaf text-white" : "border-2 border-dashed border-input")}
                    aria-hidden
                  >
                    {l.done && <Check className="size-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{l.title}</span>
                    <span className="block text-sm text-muted-foreground">{l.passage}</span>
                  </span>
                  <span className="sr-only">{l.done ? "concluída" : "pendente"}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
