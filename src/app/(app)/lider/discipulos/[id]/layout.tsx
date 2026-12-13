import { DiscipleList } from "@/components/organisms/disciple-list";
import { reasonText } from "@/lib/care";
import { requireUser } from "@/lib/session";
import { getLeaderDashboard } from "@/lib/services/group";
import { getCareAlerts } from "@/lib/services/leader-today";

/** No computador, a lista do grupo fica ao lado da ficha: o líder troca de discípulo sem voltar (ADR 0047). */
export default async function DiscipleLayout({ children, params }: LayoutProps<"/lider/discipulos/[id]">) {
  const user = await requireUser("leader");
  const [{ disciples }, alerts, { id }] = await Promise.all([getLeaderDashboard(user.id), getCareAlerts(user.id), params]);
  const badges = Object.fromEntries(alerts.map((a) => [a.id, reasonText(a.reasons[0]).badge]));
  return (
    <div className="grid gap-10 lg:grid-cols-[20rem_1fr] lg:items-start lg:gap-8">
      <aside className="hidden lg:sticky lg:top-20 lg:block lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto" aria-label="Discípulos do grupo">
        <DiscipleList disciples={disciples} badges={badges} current={id} />
      </aside>
      <div className="grid min-w-0 gap-10">{children}</div>
    </div>
  );
}
