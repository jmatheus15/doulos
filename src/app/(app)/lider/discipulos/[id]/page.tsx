import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/atoms/ui/button";
import { Section } from "@/components/molecules/section-header";
import { AttendanceHistory } from "@/components/organisms/attendance-history";
import { Diary } from "@/components/organisms/diary";
import { RemoveDiscipleButton } from "@/components/organisms/group-actions";
import { LeaderNotes } from "@/components/organisms/leader-notes";
import { PrayerList } from "@/components/organisms/prayer-list";
import { StreakCard } from "@/components/organisms/streak-card";
import { TrailProgress } from "@/components/organisms/trail-progress";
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
        <Link href="/lider" className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Voltar para o grupo">
          <ArrowLeft aria-hidden />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight">{d.name}</h1>
          <p className="truncate text-sm text-muted-foreground">{d.email}</p>
        </div>
      </div>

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

          <Section id="anotacoes" title="Minhas anotações" description={`Só você vê. ${d.name.split(" ")[0]} não tem acesso.`}>
            <LeaderNotes discipleId={id} notes={d.notes} />
          </Section>
        </div>

        <div className="grid gap-10">
          <Section id="pedidos" title={open > 0 ? `Pedidos de oração (${open} em aberto)` : "Pedidos de oração"}>
            <PrayerList prayers={d.prayers} leaderView empty="Nenhum pedido ainda." />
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
