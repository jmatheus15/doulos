import { BookOpen, HandHeart, Lock } from "lucide-react";
import { formatDay } from "@/lib/dates";
import type { DevotionalDTO } from "@/types";

/**
 * Um dia na linha do tempo do diário.
 * Texto do usuário vai como filho JSX (escapado pelo React); nunca com dangerouslySetInnerHTML.
 */
export function DevotionalItem({
  devotional: d,
  viewer = "self",
  children,
}: {
  devotional: DevotionalDTO;
  viewer?: "self" | "leader";
  children?: React.ReactNode;
}) {
  const hidden = viewer === "leader" && d.private;
  return (
    <li className="relative grid gap-2 border-l-2 border-border pb-8 pl-6 last:pb-0">
      <span className="absolute top-1.5 -left-[7px] size-3 rounded-full border-2 border-background bg-flame" aria-hidden />
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <time dateTime={d.date} className="text-sm font-semibold">
          {formatDay(d.date)}
        </time>
        {d.passage && (
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            <BookOpen className="size-3.5" aria-hidden />
            {d.passage}
          </span>
        )}
        {d.private && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Lock className="size-3" aria-hidden />
            {viewer === "self" ? "Só você lê" : "Reflexão privada"}
          </span>
        )}
      </div>

      {hidden ? (
        <p className="text-sm text-muted-foreground">Fez o devocional e preferiu guardar a reflexão para si.</p>
      ) : (
        <p className="font-serif text-[1.0625rem] leading-relaxed whitespace-pre-line wrap-anywhere">{d.reflection}</p>
      )}

      {viewer === "self" && (d.reply || d.amen) && (
        <div className="mt-1 rounded-lg bg-secondary p-3 text-sm">
          {d.amen && (
            <p className="flex items-center gap-1.5 font-medium text-primary">
              <HandHeart className="size-4" aria-hidden /> Seu líder disse amém
            </p>
          )}
          {d.reply && <p className={d.amen ? "mt-1.5" : ""}>{d.reply}</p>}
        </div>
      )}

      {children}
    </li>
  );
}

export function Timeline({ children }: { children: React.ReactNode }) {
  return <ol className="ml-1.5">{children}</ol>;
}
