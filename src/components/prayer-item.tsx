import { Check, Lock, Trash2, Undo2, Users } from "lucide-react";
import { deletePrayerAction, togglePrayerAction } from "@/actions/prayer";
import { SubmitButton } from "@/components/submit-button";
import { cn } from "@/lib/utils";
import type { PrayerDTO } from "@/types";

const audience = { leader: { label: "Só o líder", Icon: Lock }, group: { label: "Grupo", Icon: Users } };

export function PrayerItem({
  prayer,
  editable = false,
  author,
  leaderView = false,
}: {
  prayer: PrayerDTO;
  editable?: boolean;
  author?: string;
  leaderView?: boolean;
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
      {editable && (
        <div className="flex gap-2">
          <form action={togglePrayerAction}>
            <input type="hidden" name="id" value={prayer.id} />
            <input type="hidden" name="answered" value={String(!prayer.answered)} />
            <SubmitButton variant="outline" size="sm">
              {prayer.answered ? <Undo2 aria-hidden /> : <Check aria-hidden />}
              {prayer.answered ? "Reabrir" : "Deus respondeu"}
            </SubmitButton>
          </form>
          <form action={deletePrayerAction} className="ml-auto">
            <input type="hidden" name="id" value={prayer.id} />
            <SubmitButton variant="ghost" size="sm" confirmText="Apagar este pedido de oração? Não dá para desfazer." className="text-destructive">
              <Trash2 aria-hidden /> Apagar
            </SubmitButton>
          </form>
        </div>
      )}
    </li>
  );
}
