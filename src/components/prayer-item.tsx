import { Check, Trash2, Undo2 } from "lucide-react";
import { deletePrayerAction, togglePrayerAction } from "@/actions/prayer";
import { SubmitButton } from "@/components/submit-button";
import { Badge } from "@/components/ui/badge";
import type { PrayerDTO } from "@/types";

export function PrayerItem({ prayer, editable = false }: { prayer: PrayerDTO; editable?: boolean }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="grid gap-1">
        <p className={prayer.answered ? "text-sm text-muted-foreground line-through" : "text-sm"}>{prayer.text}</p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {new Date(prayer.createdAt).toLocaleDateString("pt-BR")}
          {prayer.answered && <Badge variant="secondary">Respondido 🙌</Badge>}
        </div>
      </div>
      {editable && (
        <div className="flex shrink-0 gap-2">
          <form action={togglePrayerAction}>
            <input type="hidden" name="id" value={prayer.id} />
            <SubmitButton variant="outline" size="sm">
              {prayer.answered ? <Undo2 aria-hidden /> : <Check aria-hidden />}
              {prayer.answered ? "Reabrir" : "Deus respondeu"}
            </SubmitButton>
          </form>
          <form action={deletePrayerAction}>
            <input type="hidden" name="id" value={prayer.id} />
            <SubmitButton variant="destructive" size="sm" aria-label="Apagar pedido">
              <Trash2 aria-hidden />
            </SubmitButton>
          </form>
        </div>
      )}
    </li>
  );
}
