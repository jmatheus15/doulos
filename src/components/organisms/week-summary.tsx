import { ArrowDown, ArrowUp, Equal } from "lucide-react";
import { dayKey, formatDay, weekdayShort } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { WeeklySummary } from "@/types";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Trend({ now, before, unit }: { now: number; before: number; unit?: string }) {
  const diff = now - before;
  const Icon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Equal;
  const text = diff === 0 ? "igual à semana anterior" : `${diff > 0 ? "+" : "−"}${Math.abs(diff)}${unit ?? ""} em relação à semana anterior`;
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", diff > 0 ? "text-leaf" : "text-muted-foreground")}>
      <Icon className="size-3.5" aria-hidden />
      {text}
    </span>
  );
}

/**
 * Resumo dos últimos 7 dias (ADR 0025): um gráfico de barras de uma cor só (quantos fizeram em cada dia,
 * a barra cheia é o grupo inteiro), os dias feitos por discípulo e os pedidos de oração.
 */
export function WeekSummary({ summary }: { summary: WeeklySummary }) {
  const { disciples, days, thisWeek, lastWeek, ranking, prayers } = summary;
  const today = dayKey();
  const scale = Math.max(disciples, 1);

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-3xl leading-none font-bold tracking-tight tabular-nums">
          {thisWeek} <span className="text-lg font-semibold">{thisWeek === 1 ? "devocional" : "devocionais"}</span>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">nos últimos 7 dias</p>
        <Trend now={thisWeek} before={lastWeek} />
      </div>

      {/* Gráfico: uma coluna por dia; o trilho claro é o grupo inteiro, a barra é quem fez */}
      <div aria-hidden className="grid grid-cols-7 items-end gap-2">
        {days.map((d) => (
          <div key={d.date} className="grid justify-items-center gap-1" title={`${formatDay(d.date)}: ${d.done} de ${disciples} fizeram`}>
            <span className="text-xs font-semibold tabular-nums">{d.done}</span>
            <div className="flex h-28 w-full max-w-10 items-end overflow-hidden rounded-[4px] bg-secondary">
              <div className="w-full rounded-t-[4px] bg-flame" style={{ height: `${(d.done / scale) * 100}%` }} />
            </div>
            <span className={cn("text-xs text-muted-foreground", d.date === today && "font-bold text-foreground")}>
              {d.date === today ? "Hoje" : weekdayShort(d.date)}
            </span>
          </div>
        ))}
      </div>
      {/* sr-only no div, não na tabela: a tabela ignora a largura de 1px e alargava a página no celular */}
      <div className="sr-only">
        <table>
          <caption>Quantos discípulos fizeram o devocional em cada dia, de {disciples}</caption>
          <thead>
            <tr>
              <th scope="col">Dia</th>
              <th scope="col">Fizeram</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.date}>
                <th scope="row">{formatDay(d.date)}</th>
                <td>{d.done}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {ranking.length > 0 && (
        <div className="grid gap-2">
          <h3 className="font-semibold">Dias com devocional nesta semana</h3>
          <ul className="grid gap-2">
            {ranking.map((r) => (
              <li key={r.id} className="grid grid-cols-[minmax(0,8rem)_1fr_auto] items-center gap-3 text-sm">
                <span className="truncate">{r.name}</span>
                <span className="flex gap-0.5" aria-hidden>
                  {Array.from({ length: 7 }, (_, i) => (
                    <span key={i} className={cn("h-2 flex-1 rounded-full", i < r.thisWeek ? "bg-flame" : "bg-secondary")} />
                  ))}
                </span>
                <span className="w-16 text-right tabular-nums">
                  <strong className="font-semibold">{r.thisWeek}</strong>/7
                  <span className="sr-only">
                    {" "}
                    dias; na semana anterior, {r.lastWeek}
                  </span>
                  {r.thisWeek !== r.lastWeek &&
                    (r.thisWeek > r.lastWeek ? (
                      <ArrowUp className="ml-1 inline size-3.5 text-leaf" aria-hidden />
                    ) : (
                      <ArrowDown className="ml-1 inline size-3.5 text-muted-foreground" aria-hidden />
                    ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-secondary p-4">
          <dt className="text-sm text-muted-foreground">Pedidos novos</dt>
          <dd className="text-2xl font-bold tabular-nums">{prayers.opened}</dd>
        </div>
        <div className="rounded-xl bg-leaf-soft p-4">
          <dt className="text-sm text-muted-foreground">Deus respondeu</dt>
          <dd className="text-2xl font-bold tabular-nums">{prayers.answered}</dd>
        </div>
      </dl>
      <p className="sr-only">
        {plural(prayers.opened, "pedido novo", "pedidos novos")} e {plural(prayers.answered, "pedido respondido", "pedidos respondidos")} nos últimos 7 dias.
      </p>
    </div>
  );
}
