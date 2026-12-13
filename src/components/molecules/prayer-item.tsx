import { HandHeart, Lock, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PrayerDTO } from "@/types";

const audience = { leader: { label: "Só o líder", Icon: Lock }, group: { label: "Grupo", Icon: Users } };

const names = new Intl.ListFormat("pt-BR", { type: "conjunction" });

/** Para o autor, os nomes ("Bruno e Pr. Marcos estão orando por você"); para os outros, quantos. */
function prayingText(prayer: PrayerDTO, isAuthor: boolean) {
  const n = prayer.praying.length;
  if (n === 0) return null;
  if (isAuthor) return `${names.format(prayer.praying)} ${n === 1 ? "está orando" : "estão orando"} por você`;
  return n === 1 ? "1 pessoa orando" : `${n} pessoas orando`;
}

/** Um pedido de oração. As ações (responder, apagar) entram pelo slot `actions`, vindas de um organismo. */
export function PrayerItem({
  prayer,
  author,
  leaderView = false,
  isAuthor = false,
  actions,
}: {
  prayer: PrayerDTO;
  author?: string;
  leaderView?: boolean;
  isAuthor?: boolean;
  actions?: React.ReactNode;
}) {
  const { label, Icon } = audience[prayer.visibility];
  const praying = prayingText(prayer, isAuthor);
  return (
    <li className={cn("grid gap-3 rounded-xl border bg-card p-4 has-data-removing:hidden", prayer.answered && "bg-leaf-soft/60")}>
      <div className="grid gap-1">
        {author && <p className="text-sm font-semibold">{author}</p>}
        <p className={cn("text-base wrap-anywhere", prayer.answered && "text-muted-foreground line-through decoration-leaf/60")}>{prayer.text}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{new Date(prayer.createdAt).toLocaleDateString("pt-BR")}</span>
          <span className="flex items-center gap-1">
            <Icon className="size-3" aria-hidden /> {leaderView && prayer.visibility === "leader" ? "Só para você" : label}
          </span>
          {prayer.answered && <span className="font-semibold text-leaf">Deus respondeu 🙌</span>}
        </p>
        {prayer.updates.length > 0 && (
          <ol className="mt-1 grid gap-1.5 border-l-2 border-primary/30 pl-3" aria-label="Atualizações do pedido">
            {prayer.updates.map((u) => (
              <li key={u.createdAt} className="text-sm">
                <span className="text-xs text-muted-foreground">{new Date(u.createdAt).toLocaleDateString("pt-BR")}: </span>
                {u.text}
              </li>
            ))}
          </ol>
        )}
        {praying && (
          <p className="flex items-center gap-1.5 text-sm font-medium text-primary">
            <HandHeart className="size-4 shrink-0" aria-hidden /> {praying}
          </p>
        )}
      </div>
      {actions}
    </li>
  );
}
