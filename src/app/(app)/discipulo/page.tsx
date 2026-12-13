import type { Metadata } from "next";
import Link from "next/link";
import { DevotionalForm } from "@/components/organisms/devotional-form";
import { GroupReading } from "@/components/molecules/group-reading";
import { MeetingCard } from "@/components/molecules/meeting-card";
import { RsvpButtons } from "@/components/organisms/rsvp-buttons";
import { StreakCard } from "@/components/organisms/streak-card";
import { TalkRequest } from "@/components/organisms/talk-request";
import { Welcome } from "@/components/organisms/welcome";
import { dayKey, formatLongDay } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { getOverview } from "@/lib/services/devotionals";
import { getGroupMeeting } from "@/lib/services/meeting";
import { getMyRsvp } from "@/lib/services/rsvp";
import { getGroupReading } from "@/lib/services/reading";
import { getAccount } from "@/lib/services/users";
import { verseOfDay } from "@/lib/verses";

export const metadata: Metadata = { title: "Hoje" };

export default async function DisciplePage() {
  const user = await requireUser("disciple");
  const [{ today, streak, week }, account, reading, meeting] = await Promise.all([
    getOverview(user.id, 0), // o diário tem a própria aba
    getAccount(user.id),
    getGroupReading(user.id),
    getGroupMeeting(user.id),
  ]);
  const going = meeting ? await getMyRsvp(user.id, meeting.date) : null;
  const key = dayKey();
  const verse = verseOfDay(key);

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
          {/* O título da página é a saudação (leitor de tela começa por ela; teste de UX, ADR 0048) */}
          <h1 className="text-sm font-normal text-muted-foreground">
            Olá, {user.name.split(" ")[0]}! Hoje é {formatLongDay(key).toLowerCase()}.
          </h1>
          <blockquote className="mt-3 font-serif text-2xl leading-snug text-balance sm:text-[1.75rem]">
            “{verse.text}”
            <footer className="mt-2 font-sans text-sm font-medium text-primary">{verse.ref}</footer>
          </blockquote>
        </div>
        {meeting && (
          <MeetingCard meeting={meeting}>
            <RsvpButtons date={meeting.date} going={going} />
          </MeetingCard>
        )}
        {reading && <GroupReading reading={reading} />}
        <DevotionalForm today={today} draftKey={`${user.id}:${key}`} suggestedPassage={reading?.passage} />
      </section>

      <StreakCard streak={streak} week={week} />
      {account.leaderName && (
        // "Quero conversar" (ADR 0042): discreto, no fim da tela de hoje
        <section aria-label="Conversar com seu líder" className="grid">
          <TalkRequest request={account.talkRequest} leaderName={account.leaderName} />
        </section>
      )}
      {!account.onboarded && <Welcome role="disciple" />}
    </>
  );
}
