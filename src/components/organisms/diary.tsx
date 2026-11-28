import { EmptyState } from "@/components/atoms/empty-state";
import { DevotionalItem, Timeline } from "@/components/molecules/devotional-item";
import { LeaderReply } from "@/components/organisms/leader-reply";
import type { DevotionalDTO } from "@/types";

/** Diário em linha do tempo. Para o líder, cada reflexão não privada ganha amém e resposta. */
export function Diary({ devotionals, viewer = "self", empty }: { devotionals: DevotionalDTO[]; viewer?: "self" | "leader"; empty: React.ReactNode }) {
  if (devotionals.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <Timeline>
      {devotionals.map((d) => (
        <DevotionalItem key={d.id} devotional={d} viewer={viewer}>
          {viewer === "leader" && !d.private && <LeaderReply devotional={d} />}
        </DevotionalItem>
      ))}
    </Timeline>
  );
}
