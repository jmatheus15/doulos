import type { Metadata } from "next";
import { DiscipleList } from "@/components/organisms/disciple-list";
import { InviteCodeManager } from "@/components/organisms/group-actions";
import { AttendanceForm } from "@/components/organisms/attendance-form";
import { AttentionList } from "@/components/organisms/attention-list";
import { MeetingForm } from "@/components/organisms/meeting-form";
import { ReadingForm } from "@/components/organisms/reading-form";
import { WeekSummary } from "@/components/organisms/week-summary";
import { Welcome } from "@/components/organisms/welcome";
import { Section } from "@/components/molecules/section-header";
import { formatLongDay, dayKey } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { getLeaderDashboard } from "@/lib/services/group";
import { getAttendanceMeeting } from "@/lib/services/attendance";
import { getGroupMeeting } from "@/lib/services/meeting";
import { getGroupReading } from "@/lib/services/reading";
import { getWeeklySummary } from "@/lib/services/summary";
import { getAccount } from "@/lib/services/users";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Meu grupo" };

export default async function LeaderPage() {
  const user = await requireUser("leader");
  const [{ inviteCode, disciples }, reading, summary, meeting, attendance, account] = await Promise.all([
    getLeaderDashboard(user.id),
    getGroupReading(user.id),
    getWeeklySummary(user.id),
    getGroupMeeting(user.id),
    getAttendanceMeeting(user.id),
    getAccount(user.id),
  ]);
  const done = disciples.filter((d) => d.doneToday).length;
  const total = disciples.length;

  return (
    <>
      <section className="grid gap-4">
        <p className="text-sm text-muted-foreground">{formatLongDay(dayKey())}</p>
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance">
          {total === 0 ? "Seu grupo ainda está vazio" : `${done} de ${total} já fizeram o devocional hoje`}
        </h1>
        {total > 0 && (
          // uma fatia por discípulo: o líder vê o grupo inteiro de relance
          <div className="flex h-3 gap-1" role="img" aria-label={`${done} de ${total} fizeram hoje`}>
            {disciples
              .map((d) => d.doneToday)
              .sort((a, b) => Number(b) - Number(a))
              .map((ok, i) => (
                <span key={i} className={cn("flex-1 rounded-full", ok ? "bg-leaf" : "bg-input")} />
              ))}
          </div>
        )}
      </section>

      {/* Computador: duas colunas (o dia e as pessoas | a semana e o grupo). Celular: uma coluna, nesta ordem. */}
      <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-12">
        <div className="grid gap-10">
          {total > 0 && (
            <Section id="atencao" title="Precisam de atenção" description="Há 3 dias ou mais sem devocional.">
              <AttentionList missing={summary.missing} />
            </Section>
          )}
          <Section id="discipulos" title="Discípulos">
            <DiscipleList disciples={disciples} />
          </Section>
        </div>

        <div className="grid gap-10">
          {total > 0 && (
            <Section id="semana" title="Resumo da semana">
              <WeekSummary summary={summary} />
            </Section>
          )}

          {attendance && total > 0 && (
            <Section id="presenca" title="Presença no encontro" description="Marque quem esteve no encontro.">
              <AttendanceForm meeting={attendance} disciples={disciples} />
            </Section>
          )}

          <Section id="encontro" title="Próximo encontro" description="Aparece na tela de hoje de todo o grupo até o dia do encontro.">
            <MeetingForm meeting={meeting} />
          </Section>

          <Section id="leitura" title="Leitura do grupo" description="Todos veem esta passagem na tela de hoje e ela já vem sugerida no devocional.">
            <ReadingForm reading={reading} />
          </Section>

          <section className="grid gap-3 rounded-xl bg-secondary p-5" aria-labelledby="convite">
            <div>
              <h2 id="convite" className="font-bold">
                Convide discípulos
              </h2>
              <p className="text-sm text-muted-foreground">Quem se cadastrar com este código entra no seu grupo.</p>
            </div>
            <InviteCodeManager code={inviteCode} />
          </section>
        </div>
      </div>
      {!account.onboarded && <Welcome role="leader" inviteCode={inviteCode} />}
    </>
  );
}
