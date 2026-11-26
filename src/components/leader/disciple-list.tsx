"use client";

import Link from "next/link";
import { ChevronRight, Flame, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useLeaderFilter, type StatusFilter } from "@/store/leader-filter";
import type { DiscipleSummary } from "@/types";

const tabs: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "done", label: "Fizeram hoje" },
  { value: "pending", label: "Pendentes" },
];

export function DiscipleList({ disciples }: { disciples: DiscipleSummary[] }) {
  const { status, query, setStatus, setQuery } = useLeaderFilter();
  const q = query.trim().toLowerCase();
  const visible = disciples.filter(
    (d) =>
      (status === "all" || (status === "done") === d.doneToday) && (!q || d.name.toLowerCase().includes(q)),
  );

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
                "rounded-md px-3 py-1.5 text-sm transition-colors",
                status === t.value ? "bg-background font-medium shadow-sm" : "text-muted-foreground hover:text-foreground",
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
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          {disciples.length === 0 ? "Nenhum discípulo ainda. Compartilhe seu código de convite." : "Ninguém nesse filtro."}
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {visible.map((d) => (
            <li key={d.id}>
              <Link href={`/lider/discipulos/${d.id}`} className="flex items-center gap-3 p-3 transition-colors hover:bg-muted/60">
                <span
                  className={cn("size-2.5 shrink-0 rounded-full", d.doneToday ? "bg-emerald-500" : "bg-zinc-300")}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate font-medium">{d.name}</span>
                <Badge variant={d.doneToday ? "default" : "outline"}>{d.doneToday ? "Feito" : "Pendente"}</Badge>
                <span className="flex w-12 items-center justify-end gap-1 text-sm tabular-nums text-amber-600" title="Sequência atual">
                  <Flame className="size-4" aria-hidden />
                  {d.streak}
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
