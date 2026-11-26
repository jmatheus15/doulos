import type { Metadata } from "next";
import { PrayerForm } from "@/components/disciple/prayer-form";
import { PrayerItem } from "@/components/prayer-item";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/session";
import { listPrayers } from "@/lib/services/prayers";

export const metadata: Metadata = { title: "Pedidos de oração" };

export default async function PrayerPage() {
  const user = await requireUser("disciple");
  const prayers = await listPrayers(user.id);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Pedidos de oração</CardTitle>
          <CardDescription>Seu líder vê estes pedidos para orar por você.</CardDescription>
        </CardHeader>
        <CardContent>
          <PrayerForm />
        </CardContent>
      </Card>
      {prayers.length === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Nenhum pedido ainda.</p>
      ) : (
        <ul className="grid gap-3">
          {prayers.map((p) => (
            <PrayerItem key={p.id} prayer={p} editable />
          ))}
        </ul>
      )}
    </>
  );
}
