import type { Metadata } from "next";
import Link from "next/link";
import { DevotionalForm } from "@/components/organisms/devotional-form";
import { GroupReading } from "@/components/molecules/group-reading";
import { Section } from "@/components/molecules/section-header";
import { Diary } from "@/components/organisms/diary";
import { StreakCard } from "@/components/organisms/streak-card";
import { YearCalendar } from "@/components/organisms/year-calendar";
import { buttonVariants } from "@/components/atoms/ui/button";
import { dayKey, formatLongDay } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { getOverview } from "@/lib/services/devotionals";
import { getGroupReading } from "@/lib/services/reading";
import { getAccount } from "@/lib/services/users";
import { verseOfDay } from "@/lib/verses";

export const metadata: Metadata = { title: "Hoje" };

const RECENT = 7;

export default async function DisciplePage({ searchParams }: PageProps<"/discipulo">) {
  const user = await requireUser("disciple");
  const full = (await searchParams).diario === "completo";
  const [{ today, streak, week, history, year }, account, reading] = await Promise.all([
    getOverview(user.id, full ? 60 : RECENT + 2),
    getAccount(user.id),
    getGroupReading(user.id),
  ]);
  const key = dayKey();
  const verse = verseOfDay(key);
  const past = history.filter((d) => d.date !== key);
  const shown = full ? past : past.slice(0, RECENT);

  return (
    <>
      {!account.leaderName && (
        // Sem grupo (removido ou líder apagou a conta): o devocional continua, mas ninguém acompanha
        <p role="status" className="rounded-xl bg-flame-soft p-4 text-sm">
          Você não está em um grupo, então nenhum líder acompanha seus devocionais.{" "}
          <Link href="/conta" className="font-semibold text-primary underline underline-offset-4">
            Entrar em um grupo
          </Link>
        </p>
      )}
      <section className="grid gap-6">
        <div>
          <p className="text-sm text-muted-foreground">
            Olá, {user.name.split(" ")[0]}! Hoje é {formatLongDay(key).toLowerCase()}.
          </p>
          <blockquote className="mt-3 font-serif text-2xl leading-snug text-balance sm:text-[28px]">
            “{verse.text}”
            <footer className="mt-2 font-sans text-sm font-medium text-primary">{verse.ref}</footer>
          </blockquote>
        </div>
        {reading && <GroupReading reading={reading} />}
        <DevotionalForm today={today} suggestedPassage={reading?.passage} />
      </section>

      <StreakCard streak={streak} week={week} />

      <Section id="ano" title="Meu ano">
        <YearCalendar days={year} graceDays={streak.graceDays} />
      </Section>

      <Section id="diario" title="Meu diário">
        <Diary devotionals={shown} empty="Os dias anteriores vão aparecer aqui, com o que Deus falou em cada um." />
        {!full && past.length > RECENT && (
          <Link href="/discipulo?diario=completo" className={buttonVariants({ variant: "outline", className: "justify-self-start" })}>
            Ver diário completo
          </Link>
        )}
      </Section>
    </>
  );
}
