import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Cake, House, MessageCircleHeart } from "lucide-react";
import { buttonVariants } from "@/components/atoms/ui/button";
import { Section } from "@/components/molecules/section-header";
import { AttendanceHistory } from "@/components/organisms/attendance-history";
import { CareList } from "@/components/organisms/care-list";
import { Diary } from "@/components/organisms/diary";
import { RemoveDiscipleButton } from "@/components/organisms/group-actions";
import { JourneyEditor } from "@/components/organisms/journey-editor";
import { LeaderNotes } from "@/components/organisms/leader-notes";
import { PrayerList } from "@/components/organisms/prayer-list";
import { StreakCard } from "@/components/organisms/streak-card";
import { TrailProgress } from "@/components/organisms/trail-progress";
import { JourneyTimeline } from "@/components/organisms/timeline";
import { YearCalendar } from "@/components/organisms/year-calendar";
import { requireUser } from "@/lib/session";
import { getDiscipleDetail } from "@/lib/services/group";

export const metadata: Metadata = { title: "Discípulo" };

export default async function DiscipleDetailPage({ params }: PageProps<"/lider/discipulos/[id]">) {
  const user = await requireUser("leader");
  const { id } = await params;
  const d = await getDiscipleDetail(user.id, id);
  if (!d) notFound();
  const open = d.prayers.filter((p) => !p.answered).length;

  return (
    <>
      <div className="flex items-center gap-2">
        <Link href="/lider/grupo" className={buttonVariants({ variant: "ghost", size: "icon" }) + " lg:hidden"} aria-label="Voltar para o grupo">
          <ArrowLeft aria-hidden />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight">{d.name}</h1>
          <p className="truncate text-sm text-muted-foreground">{d.email}</p>
          {d.birthDate && (
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <Cake className="size-3.5" aria-hidden /> Aniversário em {new Date(`${d.birthDate}T12:00:00Z`).toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" })}
            </p>
          )}
        </div>
        <Link href={`/lider/visitas?d=${id}#casas`} className={buttonVariants({ variant: "outline", size: "sm" }) + " ml-auto shrink-0"}>
          <House aria-hidden /> Marcar visita
        </Link>
      </div>

      {d.talkRequest && (
        <section aria-labelledby="conversa" className="grid gap-2">
          <h2 id="conversa" className="flex items-center gap-2 font-bold">
            <MessageCircleHeart className="size-5 text-primary" aria-hidden /> Pediu para conversar
          </h2>
          <CareList alerts={[{ id, name: d.name, reasons: [{ kind: "talk", note: d.talkRequest.note, since: d.talkRequest.at }] }]} />
        </section>
      )}

      {/* Ficha longa no celular: atalhos para as partes (teste de UX, ADR 0048) */}
      <nav aria-label="Partes da ficha" className="-mt-4 flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {[
          ["anotacoes", "Anotações"],
          ["pedidos", "Pedidos"],
          ["diario", "Diário"],
          ["jornada", "Jornada"],
          ["trilha", "Trilha"],
          ["encontros", "Encontros"],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-full border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
            {label}
          </a>
        ))}
      </nav>

      {/* Computador: constância, ano e anotações | pedidos e diário. Celular: uma coluna. */}
      <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-12">
        <div className="grid gap-10">
          <StreakCard streak={d.streak} week={d.week} viewer="leader" />

          <Section id="ano" title="O ano de devocionais">
            <YearCalendar days={d.year} graceDays={d.streak.graceDays} />
          </Section>

          <Section id="encontros" title="Encontros">
            <AttendanceHistory attendance={d.attendance} />
          </Section>

          <Section id="trilha" title="Trilha de discipulado">
            <TrailProgress trail={d.trail} />
          </Section>

          <Section id="jornada" title="Jornada" description="Marque as etapas da caminhada com a data. Elas entram na linha do tempo.">
            <JourneyEditor discipleId={id} journey={d.journey} />
          </Section>

          <Section id="anotacoes" title="Minhas anotações" description={`Só você vê. ${d.name.split(" ")[0]} não tem acesso.`}>
            <LeaderNotes discipleId={id} notes={d.notes} />
          </Section>
        </div>

        <div className="grid gap-10">
          <Section id="pedidos" title={open > 0 ? `Pedidos de oração (${open} em aberto)` : "Pedidos de oração"}>
            <PrayerList prayers={d.prayers} leaderView empty="Nenhum pedido ainda." />
          </Section>

          <Section id="linha-do-tempo" title="Linha do tempo">
            <JourneyTimeline items={d.timeline} />
          </Section>

          <Section id="diario" title="O que Deus tem falado">
            <Diary devotionals={d.history} viewer="leader" empty="Nenhum devocional registrado ainda." />
          </Section>
        </div>
      </div>

      <RemoveDiscipleButton id={id} name={d.name} />
    </>
  );
}
