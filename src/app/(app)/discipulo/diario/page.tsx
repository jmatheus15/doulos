import type { Metadata } from "next";
import { Section, SectionHeader } from "@/components/molecules/section-header";
import { Diary } from "@/components/organisms/diary";
import { YearCalendar } from "@/components/organisms/year-calendar";
import { requireUser } from "@/lib/session";
import { getOverview } from "@/lib/services/devotionals";

export const metadata: Metadata = { title: "Diário" };

const LIMIT = 60;

/** O caminho do discípulo: calendário do ano e as reflexões, cada uma com a resposta do líder (ADR 0024). */
export default async function DiaryPage() {
  const user = await requireUser("disciple");
  const { history, year, streak } = await getOverview(user.id, LIMIT);

  return (
    <>
      <SectionHeader level={1} title="Meu diário" description="O que Deus tem falado com você, dia após dia." />

      <Section id="ano" title="Meu ano">
        <YearCalendar days={year} graceDays={streak.graceDays} />
      </Section>

      <Section id="reflexoes" title="Reflexões" description={streak.total > LIMIT ? `As ${LIMIT} mais recentes.` : undefined}>
        <Diary devotionals={history} empty="Suas reflexões vão aparecer aqui, com o que Deus falou em cada dia." />
      </Section>
    </>
  );
}
