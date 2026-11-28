import { Lock, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PrayerDTO } from "@/types";

const audience = { leader: { label: "Só o líder", Icon: Lock }, group: { label: "Grupo", Icon: Users } };

/** Um pedido de oração. As ações (responder, apagar) entram pelo slot `actions`, vindas de um organismo. */
export function PrayerItem({
  prayer,
  author,
  leaderView = false,
  actions,
}: {
  prayer: PrayerDTO;
  author?: string;
  leaderView?: boolean;
  actions?: React.ReactNode;
}) {
  const { label, Icon } = audience[prayer.visibility];
  return (
    <li className={cn("grid gap-3 rounded-xl border bg-card p-4", prayer.answered && "bg-leaf-soft/60")}>
      <div className="grid gap-1">
        {author && <p className="text-sm font-semibold">{author}</p>}
        <p className={cn("text-base", prayer.answered && "text-muted-foreground line-through decoration-leaf/60")}>{prayer.text}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{new Date(prayer.createdAt).toLocaleDateString("pt-BR")}</span>
          <span className="flex items-center gap-1">
            <Icon className="size-3" aria-hidden /> {leaderView && prayer.visibility === "leader" ? "Só para você" : label}
          </span>
          {prayer.answered && <span className="font-semibold text-leaf">Deus respondeu 🙌</span>}
        </p>
      </div>
      {actions}
    </li>
  );
}
