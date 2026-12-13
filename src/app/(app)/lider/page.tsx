import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ClipboardList } from "lucide-react";
import { buttonVariants } from "@/components/atoms/ui/button";
import { meetingWhen } from "@/components/molecules/meeting-card";
import { RsvpSummaryLine } from "@/components/molecules/rsvp-summary";
import { Section } from "@/components/molecules/section-header";
import { AttendanceForm } from "@/components/organisms/attendance-form";
import { Birthdays } from "@/components/organisms/birthdays";
import { CareList } from "@/components/organisms/care-list";
import { FollowUps } from "@/components/organisms/follow-ups";
import { VisitsToday } from "@/components/organisms/visits-today";
import { Inbox } from "@/components/organisms/inbox";
import { Welcome } from "@/components/organisms/welcome";
import { dayKey, formatLongDay } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { getAttendanceMeeting } from "@/lib/services/attendance";
import { getLeaderDashboard } from "@/lib/services/group";
import { getLeaderToday } from "@/lib/services/leader-today";
import { getGroupMeeting } from "@/lib/services/meeting";
import { getRsvpSummary } from "@/lib/services/rsvp";
import { getAccount } from "@/lib/services/users";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Hoje" };

/** Painel "Hoje" do líder (ADR 0047): só o que pede ação. Números e ajustes do grupo ficam na aba Grupo. */
export default async function LeaderTodayPage() {
  const user = await requireUser("leader");
  const [today, { inviteCode, disciples }, meeting, attendance, account] = await Promise.all([
    getLeaderToday(user.id),
    getLeaderDashboard(user.id),
    getGroupMeeting(user.id),
    getAttendanceMeeting(user.id),
    getAccount(user.id),
  ]);
  const rsvp = meeting ? await getRsvpSummary(user.id, meeting.date) : null;
  const done = disciples.filter((d) => d.doneToday).length;
  const total = disciples.length;

  return (
    <>
      <section className="grid gap-4">
        <p className="text-sm text-muted-foreground">{formatLongDay(dayKey())}</p>
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance">
          {total === 0 ? "Seu grupo ainda está vazio" : `${done} de ${total} já fizeram o devocional hoje`}
        </h1>
        {total > 0 ? (
          // uma fatia por discípulo: o líder vê o grupo inteiro de relance
          <div className="flex h-3 gap-1" role="img" aria-label={`${done} de ${total} fizeram hoje`}>
            {disciples
              .map((d) => d.doneToday)
              .sort((a, b) => Number(b) - Number(a))
              .map((ok, i) => (
                <span key={i} className={cn("flex-1 rounded-full", ok ? "bg-leaf" : "bg-input")} />
              ))}
          </div>
        ) : (
          <Link href="/lider/grupo#convite" className={cn(buttonVariants(), "justify-self-start")}>
            Convidar discípulos
          </Link>
        )}
      </section>

      {total > 0 && (
        // Computador: as pessoas | o encontro e a agenda. Celular: uma coluna, nesta ordem.
        <div className="grid gap-10 lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-12">
          <div className="grid gap-10">
            <Section id="cuidado" title="Precisam de você" description="Quem pediu conversa, sumiu, faltou ou tem um pedido sem notícia.">
              <CareList alerts={today.alerts} />
            </Section>
            <Section id="responder" title={today.inbox.length ? `Para responder (${today.inbox.length})` : "Para responder"} description="O que chegou nos últimos 14 dias e você ainda não viu.">
              <Inbox items={today.inbox} />
            </Section>
          </div>

          <div className="grid gap-10">
            {attendance && (
              <Section id="presenca" title={attendance.date === dayKey() ? "Encontro de hoje" : "Último encontro"} description="Marque quem esteve e registre o que estudaram.">
                <AttendanceForm meeting={attendance} disciples={disciples} />
              </Section>
            )}

            <section className="grid gap-3 rounded-xl border border-primary/20 bg-card p-4" aria-labelledby="proximo-encontro">
              <h2 id="proximo-encontro" className="flex items-center gap-2 font-bold">
                <CalendarDays className="size-5 text-primary" aria-hidden /> Próximo encontro
              </h2>
              {meeting ? (
                <p className="wrap-anywhere">
                  {meeting.title && <span className="font-semibold">{meeting.title}: </span>}
                  {meetingWhen(meeting)}, em {meeting.place}
                </p>
              ) : null}
              {meeting && rsvp ? (
                <RsvpSummaryLine rsvp={rsvp} />
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum encontro marcado.</p>
              )}
              <div className="flex flex-wrap gap-2">
                <Link href="/lider/encontro" className={buttonVariants({ size: "sm" })}>
                  <ClipboardList aria-hidden /> Ver a pauta
                </Link>
                {!meeting && (
                  <Link href="/lider/grupo#encontro" className={buttonVariants({ variant: "outline", size: "sm" })}>
                    Marcar encontro
                  </Link>
                )}
              </div>
            </section>

            {(today.visits.length > 0 || today.visitors.length > 0) && (
              <Section id="visitas" title="Visitas" description="Visitas marcadas para os próximos dias e visitantes esperando uma palavra.">
                <VisitsToday visits={today.visits} visitors={today.visitors} />
              </Section>
            )}

            {today.followUps.length > 0 && (
              <Section id="passos" title="Próximos passos" description="Das suas anotações: atrasados e desta semana.">
                <FollowUps items={today.followUps} />
              </Section>
            )}

            {today.birthdays.length > 0 && (
              <Section id="aniversarios" title="Aniversários">
                <Birthdays items={today.birthdays} />
              </Section>
            )}
          </div>
        </div>
      )}
      {!account.onboarded && <Welcome role="leader" inviteCode={inviteCode} />}
    </>
  );
}
