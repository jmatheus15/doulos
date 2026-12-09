import { EmptyState } from "@/components/atoms/empty-state";
import { PrayerItem } from "@/components/molecules/prayer-item";
import { PrayerActions } from "@/components/organisms/prayer-actions";
import { PrayingButton } from "@/components/organisms/praying-button";
import type { GroupPrayerDTO, PrayerDTO } from "@/types";

/** Lista de pedidos de oração usada pelo discípulo, pelo mural e pelo líder (uma lista só, DRY). */
export function PrayerList({
  prayers,
  empty,
  editable = false,
  leaderView = false,
  canPray = false,
}: {
  prayers: (PrayerDTO | GroupPrayerDTO)[];
  empty: React.ReactNode;
  /** Pedidos da própria pessoa: responder, apagar e ver quem está orando. */
  editable?: boolean;
  leaderView?: boolean;
  /** Mostra o botão "Estou orando" (mural e líder). */
  canPray?: boolean;
}) {
  if (prayers.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <ul className="grid gap-3">
      {prayers.map((p) => (
        <PrayerItem
          key={p.id}
          prayer={p}
          author={"author" in p ? p.author : undefined}
          leaderView={leaderView}
          isAuthor={editable}
          actions={editable ? <PrayerActions prayer={p} /> : canPray && !p.answered ? <PrayingButton prayer={p} /> : undefined}
        />
      ))}
    </ul>
  );
}
