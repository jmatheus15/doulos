import type { Metadata } from "next";
import { Section, SectionHeader } from "@/components/molecules/section-header";
import { PrayerList } from "@/components/organisms/prayer-list";
import { requireUser } from "@/lib/session";
import { listLeaderPrayers } from "@/lib/services/prayers";

export const metadata: Metadata = { title: "Oração do grupo" };

export default async function LeaderPrayerPage() {
  const user = await requireUser("leader");
  const prayers = await listLeaderPrayers(user.id);
  const open = prayers.filter((p) => !p.answered);
  const answered = prayers.filter((p) => p.answered);

  return (
    <>
      <SectionHeader
        level={1}
        title="Pedidos de oração"
        description="Todos os pedidos do seu grupo. Os marcados “Só para você” não aparecem no mural dos discípulos."
      />
      {/* Computador: em aberto | respondidos, lado a lado */}
      <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-12">
        <Section id="abertos" title={`Orando (${open.length})`}>
          <PrayerList prayers={open} leaderView canPray empty="Nenhum pedido em aberto." />
        </Section>
        {answered.length > 0 && (
          <Section id="respondidos" title={`Deus respondeu (${answered.length})`}>
            <PrayerList prayers={answered} leaderView empty={null} />
          </Section>
        )}
      </div>
    </>
  );
}
