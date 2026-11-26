import { BookOpen } from "lucide-react";
import { formatDay } from "@/lib/dates";
import type { DevotionalDTO } from "@/types";

/** Texto do usuário vai como filho JSX (escapado pelo React); nunca com dangerouslySetInnerHTML. */
export function DevotionalItem({ devotional }: { devotional: DevotionalDTO }) {
  return (
    <article className="rounded-lg border p-4">
      <header className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <time dateTime={devotional.date} className="text-sm font-medium capitalize">
          {formatDay(devotional.date)}
        </time>
        {devotional.passage && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <BookOpen className="size-3.5" aria-hidden />
            {devotional.passage}
          </span>
        )}
      </header>
      <p className="whitespace-pre-line text-sm leading-relaxed">{devotional.reflection}</p>
    </article>
  );
}
