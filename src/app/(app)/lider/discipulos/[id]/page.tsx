import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DevotionalItem } from "@/components/devotional-item";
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

  return (
    <>
      <div className="flex items-center gap-3">
        <Link href="/lider" className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Voltar">
          <ArrowLeft aria-hidden />
        </Link>
        <div>
          <h1 className="text-xl font-semibold">{d.name}</h1>
          <p className="text-sm text-muted-foreground">{d.email}</p>
        </div>
      </div>

      <StreakCard streak={d.streak} week={d.week} />

      <section className="grid gap-3">
        <h2 className="font-semibold">Pedidos de oração</h2>
        {d.prayers.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum pedido.</p>
        ) : (
          <ul className="grid gap-3">
            {d.prayers.map((p) => (
              <PrayerItem key={p.id} prayer={p} />
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="font-semibold">O que Deus tem falado</h2>
        {d.history.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum devocional registrado ainda.</p>
        ) : (
          d.history.map((dev) => <DevotionalItem key={dev.id} devotional={dev} />)
        )}
      </section>
    </>
  );
}
