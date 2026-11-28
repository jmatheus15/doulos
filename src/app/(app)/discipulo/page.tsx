import type { Metadata } from "next";
import Link from "next/link";
import { DevotionalForm } from "@/components/disciple/devotional-form";
import { DevotionalItem, Timeline } from "@/components/devotional-item";
import { StreakCard } from "@/components/streak-card";
import { buttonVariants } from "@/components/ui/button";
import { dayKey, formatLongDay } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { getOverview } from "@/lib/services/devotionals";
import { verseOfDay } from "@/lib/verses";

export const metadata: Metadata = { title: "Hoje" };

const RECENT = 7;

export default async function DisciplePage({ searchParams }: PageProps<"/discipulo">) {
  const user = await requireUser("disciple");
  const full = (await searchParams).diario === "completo";
  const { today, streak, week, history } = await getOverview(user.id, full ? 60 : RECENT + 2);
  const key = dayKey();
  const verse = verseOfDay(key);
  const past = history.filter((d) => d.date !== key);
  const shown = full ? past : past.slice(0, RECENT);

  return (
    <>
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
        <DevotionalForm key={today?.id ?? "novo"} today={today} />
      </section>

      <StreakCard streak={streak} week={week} />

      <section className="grid gap-5" aria-labelledby="diario">
        <h2 id="diario" className="text-xl font-bold tracking-tight">
          Meu diário
        </h2>
        {shown.length === 0 ? (
          <p className="text-muted-foreground">Os dias anteriores vão aparecer aqui, com o que Deus falou em cada um.</p>
        ) : (
          <Timeline>
            {shown.map((d) => (
              <DevotionalItem key={d.id} devotional={d} />
            ))}
          </Timeline>
        )}
        {!full && past.length > RECENT && (
          <Link href="/discipulo?diario=completo" className={buttonVariants({ variant: "outline", className: "justify-self-start" })}>
            Ver diário completo
          </Link>
        )}
      </section>
    </>
  );
}
