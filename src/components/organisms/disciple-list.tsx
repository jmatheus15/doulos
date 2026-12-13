"use client";

import Link from "next/link";
import { ChevronRight, Flame, Search } from "lucide-react";
import { Avatar } from "@/components/atoms/avatar";
import { Input } from "@/components/atoms/ui/input";
import { WeekDots } from "@/components/molecules/week-dots";
import { sinceLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { useLeaderFilter, type StatusFilter } from "@/store/leader-filter";
import type { DiscipleSummary } from "@/types";

const tabs: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendentes" },
  { value: "done", label: "Fizeram hoje" },
];

/** Lista do grupo (ADR 0047): iniciais, os 7 dias em bolinhas e o motivo de cuidado (`badges`, por id). */
export function DiscipleList({ disciples, badges = {}, current }: { disciples: DiscipleSummary[]; badges?: Record<string, string>; current?: string }) {
  const { status, query, setStatus, setQuery } = useLeaderFilter();
  const q = query.trim().toLowerCase();
  const visible = disciples
    .filter((d) => (status === "all" || (status === "done") === d.doneToday) && (!q || d.name.toLowerCase().includes(q)))
    // quem ainda não fez vem primeiro: é com quem o líder precisa falar
    .sort((a, b) => Number(a.doneToday) - Number(b.doneToday) || a.name.localeCompare(b.name));

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Filtrar por status" className="flex gap-1 rounded-lg bg-muted p-1">
          {tabs.map((t) => (
            <button
              key={t.value}
              role="tab"
              aria-selected={status === t.value}
              onClick={() => setStatus(t.value)}
              className={cn(
                "flex-1 rounded-md px-3 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-ring sm:flex-none",
                status === t.value ? "bg-background font-semibold shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative sm:w-56">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome" aria-label="Buscar discípulo" className="pl-8" />
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground">
          {disciples.length === 0 ? "Nenhum discípulo ainda. Envie o código de convite." : "Ninguém nesse filtro."}
        </p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {visible.map((d) => (
            <li key={d.id}>
              <Link
                href={`/lider/discipulos/${d.id}`}
                aria-current={current === d.id ? "page" : undefined}
                className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/60 focus-visible:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-[current=page]:bg-secondary"
              >
                <Avatar name={d.name} />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="truncate font-semibold">{d.name}</span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <WeekDots week={d.week} />
                    <span className={d.doneToday ? "text-leaf" : "text-muted-foreground"}>{d.doneToday ? "Fez hoje" : `Último devocional: ${sinceLabel(d.lastDate)}`}</span>
                  </span>
                  {badges[d.id] && <span className="justify-self-start rounded-full bg-flame-soft px-2 py-0.5 text-xs font-medium text-flame-ink">{badges[d.id]}</span>}
                </span>
                <span
                  className={cn("flex items-center gap-1 text-sm font-semibold tabular-nums", d.streak > 0 ? "text-flame-ink" : "text-muted-foreground")}
                  title={`${d.streak} dias seguidos`}
                >
                  <Flame className="size-4" aria-hidden />
                  {d.streak}
                  <span className="sr-only">dias seguidos</span>
                </span>
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
