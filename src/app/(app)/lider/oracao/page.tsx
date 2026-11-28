import type { Metadata } from "next";
import { PrayerItem } from "@/components/prayer-item";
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pedidos de oração</h1>
        <p className="text-muted-foreground">
          Todos os pedidos do seu grupo. Os marcados “Só para você” não aparecem no mural dos discípulos.
        </p>
      </div>

      <section className="grid gap-4" aria-labelledby="abertos">
        <h2 id="abertos" className="text-xl font-bold tracking-tight">
          Orando ({open.length})
        </h2>
        {open.length === 0 ? (
          <p className="text-muted-foreground">Nenhum pedido em aberto.</p>
        ) : (
          <ul className="grid gap-3">
            {open.map((p) => (
              <PrayerItem key={p.id} prayer={p} author={p.author} leaderView />
            ))}
          </ul>
        )}
      </section>

      {answered.length > 0 && (
        <section className="grid gap-4" aria-labelledby="respondidos">
          <h2 id="respondidos" className="text-xl font-bold tracking-tight">
            Deus respondeu ({answered.length})
          </h2>
          <ul className="grid gap-3">
            {answered.map((p) => (
              <PrayerItem key={p.id} prayer={p} author={p.author} leaderView />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
