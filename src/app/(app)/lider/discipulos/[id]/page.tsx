import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DevotionalItem, Timeline } from "@/components/devotional-item";
import { LeaderReply } from "@/components/leader/leader-reply";
import { PrayerItem } from "@/components/prayer-item";
import { StreakCard } from "@/components/streak-card";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/session";
import { getDiscipleDetail } from "@/lib/services/group";

export const metadata: Metadata = { title: "Discípulo" };

export default async function DiscipleDetailPage({ params }: PageProps<"/lider/discipulos/[id]">) {
  const user = await requireUser("leader");
  const { id } = await params;
  const d = await getDiscipleDetail(user.id, id);
  if (!d) notFound();
  const openPrayers = d.prayers.filter((p) => !p.answered);

  return (
    <>
      <div className="flex items-center gap-2">
        <Link href="/lider" className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Voltar para o grupo">
          <ArrowLeft aria-hidden />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight">{d.name}</h1>
          <p className="truncate text-sm text-muted-foreground">{d.email}</p>
        </div>
      </div>

      <StreakCard streak={d.streak} week={d.week} viewer="leader" />

      <section className="grid gap-4" aria-labelledby="pedidos">
        <h2 id="pedidos" className="text-xl font-bold tracking-tight">
          Pedidos de oração {openPrayers.length > 0 && <span className="text-muted-foreground">({openPrayers.length} em aberto)</span>}
        </h2>
        {d.prayers.length === 0 ? (
          <p className="text-muted-foreground">Nenhum pedido ainda.</p>
        ) : (
          <ul className="grid gap-3">
            {d.prayers.map((p) => (
              <PrayerItem key={p.id} prayer={p} leaderView />
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-5" aria-labelledby="diario">
        <h2 id="diario" className="text-xl font-bold tracking-tight">
          O que Deus tem falado
        </h2>
        {d.history.length === 0 ? (
          <p className="text-muted-foreground">Nenhum devocional registrado ainda.</p>
        ) : (
          <Timeline>
            {d.history.map((dev) => (
              <DevotionalItem key={dev.id} devotional={dev} viewer="leader">
                {!dev.private && <LeaderReply devotional={dev} />}
              </DevotionalItem>
            ))}
          </Timeline>
        )}
      </section>
    </>
  );
}
