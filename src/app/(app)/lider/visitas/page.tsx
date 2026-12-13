import type { Metadata } from "next";
import { Section } from "@/components/molecules/section-header";
import { VisitorList } from "@/components/organisms/visitor-list";
import { VisitsPlanner } from "@/components/organisms/visits-planner";
import { dayKey } from "@/lib/dates";
import { siteUrl } from "@/lib/mail";
import { requireUser } from "@/lib/session";
import { getAttendanceMeeting } from "@/lib/services/attendance";
import { getAccount } from "@/lib/services/users";
import { listVisitors } from "@/lib/services/visitors";
import { getVisitsPanel } from "@/lib/services/visits";

export const metadata: Metadata = { title: "Visitas" };

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

/** Painel de visitas do líder (ADR 0050): os visitantes do encontro e as visitas às casas dos discípulos. */
export default async function VisitsPage({ searchParams }: { searchParams: Promise<{ d?: string | string[]; data?: string | string[] }> }) {
  const user = await requireUser("leader");
  const { d, data } = await searchParams;
  const [visitors, panel, meeting, account] = await Promise.all([listVisitors(user.id), getVisitsPanel(user.id), getAttendanceMeeting(user.id), getAccount(user.id)]);
  // O visitante normalmente é registrado depois do encontro: a data já vem com o dia do último encontro
  const asked = one(data);
  const meetingDate = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= dayKey() ? asked : (meeting?.date ?? dayKey());
  const invite = account.inviteCode ? { code: account.inviteCode, signupUrl: `${siteUrl()}/cadastro` } : null;

  return (
    <>
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Visitas</h1>
        <p className="text-muted-foreground">Quem visitou o encontro e as visitas que você faz ao grupo.</p>
      </div>

      <nav aria-label="Partes da página" className="-mt-4 flex gap-2 lg:hidden">
        {[
          ["visitantes", "Visitantes"],
          ["casas", "Visitas às casas"],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-full border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
            {label}
          </a>
        ))}
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-12">
        <Section id="visitantes" title="Visitantes do encontro" description="Uma palavra depois da primeira visita faz diferença. O painel Hoje lembra de quem ainda não recebeu.">
          <VisitorList visitors={visitors} meetingDate={meetingDate} invite={invite} />
        </Section>
        <Section id="casas" title="Visitas às casas" description="Agende a próxima e veja quem está há mais tempo sem receber você.">
          <VisitsPlanner panel={panel} preselect={one(d)} />
        </Section>
      </div>
    </>
  );
}
