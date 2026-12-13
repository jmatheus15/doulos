import { BookOpen, Flag, HandHeart, House, Route, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/atoms/empty-state";
import { formatDay } from "@/lib/dates";
import type { TimelineItem } from "@/types";

const ICONS = { joined: Flag, first_devotional: BookOpen, journey: Sparkles, lesson: Route, prayer_answered: HandHeart, visit: House };

/** Linha do tempo da caminhada do discípulo (ADR 0044), do mais recente para o mais antigo. */
export function JourneyTimeline({ items }: { items: TimelineItem[] }) {
  if (items.length === 0) return <EmptyState>Nenhum marco ainda.</EmptyState>;
  return (
    <ol className="relative grid gap-4 border-l-2 border-border pl-6">
      {items.map((t, i) => {
        const Icon = ICONS[t.kind];
        return (
          <li key={i} className="relative">
            <span
              className={`absolute top-0 -left-[2.0625rem] flex size-6 items-center justify-center rounded-full ring-4 ring-background ${t.kind === "journey" ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"}`}
              aria-hidden
            >
              <Icon className="size-3.5" />
            </span>
            <p className="text-xs text-muted-foreground">{formatDay(t.date)}</p>
            <p className={t.kind === "journey" ? "font-semibold" : undefined}>{t.text}</p>
          </li>
        );
      })}
    </ol>
  );
}
