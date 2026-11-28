import type { Metadata } from "next";
import { PrayerForm } from "@/components/disciple/prayer-form";
import { PrayerItem } from "@/components/prayer-item";
import { requireUser } from "@/lib/session";
import { listGroupPrayers, listPrayers } from "@/lib/services/prayers";

export const metadata: Metadata = { title: "Oração" };

export default async function PrayerPage() {
  const user = await requireUser("disciple");
  const [mine, wall] = await Promise.all([listPrayers(user.id), listGroupPrayers(user.id)]);
  const others = wall.filter((p) => p.authorId !== user.id);

  return (
    <>
      <section className="grid gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Pedidos de oração</h1>
        <PrayerForm />
      </section>

      <section className="grid gap-4" aria-labelledby="meus">
        <h2 id="meus" className="text-xl font-bold tracking-tight">
          Meus pedidos
        </h2>
        {mine.length === 0 ? (
          <p className="text-muted-foreground">Quando você fizer um pedido, ele aparece aqui. Marque “Deus respondeu” quando a resposta vier.</p>
        ) : (
          <ul className="grid gap-3">
            {mine.map((p) => (
              <PrayerItem key={p.id} prayer={p} editable />
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-4" aria-labelledby="mural">
        <div>
          <h2 id="mural" className="text-xl font-bold tracking-tight">
            Mural do grupo
          </h2>
          <p className="text-sm text-muted-foreground">Pedidos que seus irmãos compartilharam com todo o grupo.</p>
        </div>
        {others.length === 0 ? (
          <p className="text-muted-foreground">Ninguém do grupo compartilhou um pedido ainda.</p>
        ) : (
          <ul className="grid gap-3">
            {others.map((p) => (
              <PrayerItem key={p.id} prayer={p} author={p.author} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
