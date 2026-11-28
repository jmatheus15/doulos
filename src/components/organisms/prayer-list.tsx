import { EmptyState } from "@/components/atoms/empty-state";
import { PrayerItem } from "@/components/molecules/prayer-item";
import { PrayerActions } from "@/components/organisms/prayer-actions";
import type { GroupPrayerDTO, PrayerDTO } from "@/types";

/** Lista de pedidos de oração usada pelo discípulo, pelo mural e pelo líder (uma lista só, DRY). */
export function PrayerList({
  prayers,
  empty,
  editable = false,
  leaderView = false,
}: {
  prayers: (PrayerDTO | GroupPrayerDTO)[];
  empty: React.ReactNode;
  editable?: boolean;
  leaderView?: boolean;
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
          actions={editable ? <PrayerActions prayer={p} /> : undefined}
        />
      ))}
    </ul>
  );
}
