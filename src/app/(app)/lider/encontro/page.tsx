import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { EmptyState } from "@/components/atoms/empty-state";
import { PrintButton } from "@/components/atoms/print-button";
import { buttonVariants } from "@/components/atoms/ui/button";
import { meetingWhen } from "@/components/molecules/meeting-card";
import { RsvpSummaryLine } from "@/components/molecules/rsvp-summary";
import { Section } from "@/components/molecules/section-header";
import { Birthdays } from "@/components/organisms/birthdays";
import { PrayerList } from "@/components/organisms/prayer-list";
import { formatDay, formatLongDay } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { getMeetingAgenda } from "@/lib/services/meeting";

export const metadata: Metadata = { title: "Pauta do encontro" };

/** Pauta do próximo encontro (ADR 0045): só o líder vê. Dá para imprimir e levar. */
export default async function MeetingAgendaPage() {
  const user = await requireUser("leader");
  const a = await getMeetingAgenda(user.id);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/lider" className={buttonVariants({ variant: "ghost", size: "icon" }) + " print:hidden"} aria-label="Voltar para Hoje">
          <ArrowLeft aria-hidden />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold tracking-tight">Pauta do encontro</h1>
          <p className="text-muted-foreground">{a.meeting ? `${a.meeting.title ? `${a.meeting.title}: ` : ""}${meetingWhen(a.meeting)}, em ${a.meeting.place}` : "Nenhum encontro marcado ainda."}</p>
          {a.rsvp && <RsvpSummaryLine rsvp={a.rsvp} />}
        </div>
        <PrintButton />
      </div>
      <p className="flex items-start gap-2 rounded-xl bg-secondary p-4 text-sm">
        <Lock className="mt-0.5 size-4 shrink-0" aria-hidden /> Só você vê esta pauta. Antes de ler a reflexão de alguém em voz alta, peça licença.
      </p>

      <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-12">
        <div className="grid gap-10">
          {a.last && (
            <Section id="anterior" title="No último encontro" description={formatLongDay(a.last.date)}>
              <div className="grid gap-2 rounded-xl border bg-card p-4">
                {a.last.summary ? <p className="whitespace-pre-line wrap-anywhere">{a.last.summary}</p> : <p className="text-sm text-muted-foreground">Nada foi registrado sobre este encontro.</p>}
                {a.last.absent.length > 0 && <p className="text-sm text-muted-foreground">Faltaram: {a.last.absent.join(", ")}. Vale perguntar como estão.</p>}
              </div>
            </Section>
          )}

          <Section id="orar-juntos" title="Para orar juntos" description="Pedidos abertos que foram compartilhados com o grupo.">
            <PrayerList prayers={a.groupPrayers} leaderView canPray empty="Nenhum pedido do grupo em aberto." />
          </Section>

          <Section id="orar-voce" title="Para você orar" description="Pedidos feitos só para você. Ore por eles, mas não leia no grupo.">
            <PrayerList prayers={a.leaderPrayers} leaderView canPray empty="Nenhum pedido em aberto." />
          </Section>
        </div>

        <div className="grid gap-10">
          <Section id="destaques" title="Reflexões para comentar" description="As que você destacou nos últimos 30 dias.">
            {a.highlights.length === 0 ? (
              <EmptyState>Nenhuma reflexão destacada. Toque em “Destacar” numa reflexão para ela aparecer aqui.</EmptyState>
            ) : (
              <ul className="grid gap-3">
                {a.highlights.map((h) => (
                  <li key={h.id} className="grid gap-1 rounded-xl border bg-card p-4">
                    <p className="text-sm text-muted-foreground">
                      {h.name}, {formatDay(h.date)}
                      {h.passage && `, ${h.passage}`}
                    </p>
                    <p className="font-serif text-[1.0625rem] leading-relaxed whitespace-pre-line wrap-anywhere">{h.reflection}</p>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section id="licoes" title="Trilha nesta semana" description="Lições concluídas nos últimos 7 dias.">
            {a.lessons.length === 0 ? (
              <EmptyState>Ninguém concluiu lição nesta semana.</EmptyState>
            ) : (
              <ul className="grid gap-2">
                {a.lessons.map((l) => (
                  <li key={l.title} className="rounded-xl border bg-card p-3">
                    <p className="font-semibold">{l.title}</p>
                    <p className="text-sm text-muted-foreground">{l.names.join(", ")}</p>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {a.birthdays.length > 0 && (
            <Section id="aniversarios" title="Aniversários">
              <Birthdays items={a.birthdays} />
            </Section>
          )}
        </div>
      </div>
    </>
  );
}
