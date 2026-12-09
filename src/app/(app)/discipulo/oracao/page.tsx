import type { Metadata } from "next";
import { Section, SectionHeader } from "@/components/molecules/section-header";
import { PrayerForm } from "@/components/organisms/prayer-form";
import { PrayerList } from "@/components/organisms/prayer-list";
import { requireUser } from "@/lib/session";
import { listGroupPrayers, listPrayers } from "@/lib/services/prayers";

export const metadata: Metadata = { title: "Oração" };

export default async function PrayerPage() {
  const user = await requireUser("disciple");
  const [mine, wall] = await Promise.all([listPrayers(user.id), listGroupPrayers(user.id)]);

  return (
    <>
      <section className="grid gap-4">
        <SectionHeader level={1} title="Pedidos de oração" />
        <PrayerForm />
      </section>

      <Section id="meus" title="Meus pedidos">
        <PrayerList
          prayers={mine}
          editable
          empty="Quando você fizer um pedido, ele aparece aqui. Marque “Deus respondeu” quando a resposta vier."
        />
      </Section>

      <Section id="mural" title="Mural do grupo" description="Pedidos que seus irmãos compartilharam com todo o grupo. Toque em “Estou orando” para que saibam.">
        <PrayerList prayers={wall.filter((p) => p.authorId !== user.id)} canPray empty="Ninguém do grupo compartilhou um pedido ainda." />
      </Section>
    </>
  );
}
