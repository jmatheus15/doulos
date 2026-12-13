import Link from "next/link";
import { EmptyState } from "@/components/atoms/empty-state";
import type { MonthlyReport } from "@/types";

const pct = (n: number, of: number) => (of > 0 ? `${Math.round((n / of) * 100)}%` : "—");

function Stat({ label, value, detail }: { label: string; value: React.ReactNode; detail: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl leading-none font-bold tracking-tight tabular-nums">{value}</dd>
      <dd className="mt-1 text-sm text-muted-foreground">{detail}</dd>
    </div>
  );
}

/** Relatório do mês do grupo (ADR 0034): números do grupo e uma linha por discípulo. Também serve para imprimir. */
export function MonthReport({ report }: { report: MonthlyReport }) {
  const { days, meetings, totals, disciples } = report;
  if (disciples.length === 0) return <EmptyState>Seu grupo ainda não tem discípulos. Compartilhe o código de convite no painel do grupo.</EmptyState>;
  const n = disciples.length;

  return (
    <div className="grid gap-6">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Devocionais" value={totals.devotionals} detail={`${pct(totals.devotionals, days * n)} dos dias possíveis`} />
        <Stat label="Presença" value={meetings ? pct(totals.attended, meetings * n) : "—"} detail={meetings ? `em ${meetings} ${meetings === 1 ? "encontro" : "encontros"}` : "nenhum encontro marcado"} />
        <Stat label="Pedidos de oração" value={totals.prayersOpened} detail={`${totals.prayersAnswered} ${totals.prayersAnswered === 1 ? "respondido" : "respondidos"} no mês`} />
        <Stat label="Lições da trilha" value={totals.lessons} detail="concluídas no mês" />
      </dl>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <caption className="sr-only">Números de cada discípulo no mês</caption>
          <thead className="border-b bg-muted/50 text-left text-xs text-muted-foreground sm:text-sm">
            <tr>
              <th scope="col" className="p-2 sm:p-3 font-medium">Discípulo</th>
              <th scope="col" className="p-2 sm:p-3 text-right font-medium">Devocionais</th>
              <th scope="col" className="p-2 sm:p-3 text-right font-medium">Presença</th>
              <th scope="col" className="p-2 sm:p-3 text-right font-medium">Pedidos</th>
              <th scope="col" className="p-2 sm:p-3 text-right font-medium">Lições</th>
            </tr>
          </thead>
          <tbody className="divide-y tabular-nums">
            {disciples.map((d) => (
              <tr key={d.id}>
                <th scope="row" className="p-2 sm:p-3 text-left font-semibold">
                  <Link href={`/lider/discipulos/${d.id}`} className="hover:underline">
                    {d.name}
                  </Link>
                </th>
                <td className="p-2 sm:p-3 text-right">
                  {d.devotionals} <span className="hidden text-muted-foreground sm:inline">de {days}</span>
                </td>
                <td className="p-2 sm:p-3 text-right">{meetings ? <>{d.attended} <span className="hidden text-muted-foreground sm:inline">de {meetings}</span></> : "—"}</td>
                <td className="p-2 sm:p-3 text-right">
                  {d.prayersOpened}
                  {d.prayersAnswered > 0 && <span className="block text-xs text-leaf">{d.prayersAnswered} {d.prayersAnswered === 1 ? "respondido" : "respondidos"}</span>}
                </td>
                <td className="p-2 sm:p-3 text-right">{d.lessons}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        {days === 1 ? "1 dia contado" : `${days} dias contados`}. Entram só os discípulos que estão no grupo hoje. Pedidos respondidos contam no mês em que Deus respondeu.
      </p>
    </div>
  );
}
