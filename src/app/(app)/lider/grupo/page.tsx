import type { Metadata } from "next";
import Link from "next/link";
import { ChartColumn, House } from "lucide-react";
import { buttonVariants } from "@/components/atoms/ui/button";
import { Section } from "@/components/molecules/section-header";
import { DiscipleList } from "@/components/organisms/disciple-list";
import { InviteCodeManager } from "@/components/organisms/group-actions";
import { MeetingForm } from "@/components/organisms/meeting-form";
import { ScheduleEditor } from "@/components/organisms/schedule-editor";
import { ReadingForm } from "@/components/organisms/reading-form";
import { TrendChart } from "@/components/organisms/trend-chart";
import { WeekSummary } from "@/components/organisms/week-summary";
import { reasonText } from "@/lib/care";
import { requireUser } from "@/lib/session";
import { getLeaderDashboard } from "@/lib/services/group";
import { getCareAlerts } from "@/lib/services/leader-today";
import { getMeetingSchedule } from "@/lib/services/meeting";
import { getGroupReading } from "@/lib/services/reading";
import { getGroupTrend } from "@/lib/services/report";
import { getWeeklySummary } from "@/lib/services/summary";

export const metadata: Metadata = { title: "Meu grupo" };

/** Aba Grupo do líder (ADR 0047): a lista, os números, a tendência e os ajustes do grupo. */
export default async function LeaderGroupPage() {
  const user = await requireUser("leader");
  const [{ inviteCode, disciples }, alerts, summary, trend, meetings, reading] = await Promise.all([
    getLeaderDashboard(user.id),
    getCareAlerts(user.id),
    getWeeklySummary(user.id),
    getGroupTrend(user.id),
    getMeetingSchedule(user.id),
    getGroupReading(user.id),
  ]);
  const badges = Object.fromEntries(alerts.map((a) => [a.id, reasonText(a.reasons[0]).badge]));
  const total = disciples.length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Meu grupo</h1>
          <p className="text-muted-foreground">{total === 1 ? "1 discípulo" : `${total} discípulos`}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/lider/visitas" className={buttonVariants({ variant: "outline" })}>
            <House aria-hidden /> Visitas
          </Link>
          <Link href="/lider/relatorio" className={buttonVariants({ variant: "outline" })}>
            <ChartColumn aria-hidden /> Relatório do mês
          </Link>
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-12">
        <div className="grid gap-10">
          <Section id="discipulos" title="Discípulos">
            <DiscipleList disciples={disciples} badges={badges} />
          </Section>
          <section id="convite" className="grid scroll-mt-24 gap-3 rounded-xl bg-secondary p-5" aria-labelledby="convite-titulo">
            <div>
              <h2 id="convite-titulo" className="font-bold">
                Convide discípulos
              </h2>
              <p className="text-sm text-muted-foreground">Quem se cadastrar com este código entra no seu grupo.</p>
            </div>
            <InviteCodeManager code={inviteCode} />
          </section>
        </div>

        <div className="grid gap-10">
          {total > 0 && (
            <>
              <Section id="semana" title="Resumo da semana">
                <WeekSummary summary={summary} />
              </Section>
              <Section id="tendencia" title="Últimas 12 semanas" description="A direção do grupo: constância no devocional e presença nos encontros.">
                <TrendChart trend={trend} />
              </Section>
            </>
          )}
          <Section id="encontro" title="Encontros" description="Cadastre uma vez os encontros de toda semana. O grupo vê sempre o próximo na tela de hoje e recebe o aviso na véspera.">
            <ScheduleEditor schedule={meetings.schedule} upcoming={meetings.upcoming} />
            <div className="grid gap-3 border-t pt-4">
              <div>
                <h3 className="font-semibold">Encontro extra</h3>
                <p className="text-sm text-muted-foreground">Para uma data só: um retiro, uma confraternização ou a troca de dia numa semana.</p>
              </div>
              <MeetingForm meeting={meetings.extra} />
            </div>
          </Section>
          <Section id="leitura" title="Leitura do grupo" description="Todos veem esta passagem na tela de hoje e ela já vem sugerida no devocional.">
            <ReadingForm reading={reading} />
          </Section>
        </div>
      </div>
    </>
  );
}
