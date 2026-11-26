import type { Metadata } from "next";
import { DiscipleList } from "@/components/leader/disciple-list";
import { InviteCode } from "@/components/leader/invite-code";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/session";
import { getLeaderDashboard } from "@/lib/services/group";

export const metadata: Metadata = { title: "Meu grupo" };

export default async function LeaderPage() {
  const user = await requireUser("leader");
  const { inviteCode, disciples } = await getLeaderDashboard(user.id);
  const done = disciples.filter((d) => d.doneToday).length;

  return (
    <>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <Stat label="Discípulos" value={disciples.length} />
        <Stat label="Fizeram hoje" value={done} accent="text-emerald-600" />
        <Stat label="Pendentes" value={disciples.length - done} accent="text-amber-600" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Código de convite</CardTitle>
          <CardDescription>Envie para seus discípulos usarem no cadastro.</CardDescription>
        </CardHeader>
        <CardContent>
          <InviteCode code={inviteCode} />
        </CardContent>
      </Card>

      <section className="grid gap-3">
        <h2 className="font-semibold">Devocional de hoje</h2>
        <DiscipleList disciples={disciples} />
      </section>
    </>
  );
}

function Stat({ label, value, accent = "" }: { label: string; value: number; accent?: string }) {
  return (
    <div className="rounded-xl border bg-card p-3 sm:p-4">
      <p className="text-xs text-muted-foreground sm:text-sm">{label}</p>
      <p className={`text-3xl font-bold tabular-nums ${accent}`}>{value}</p>
    </div>
  );
}
