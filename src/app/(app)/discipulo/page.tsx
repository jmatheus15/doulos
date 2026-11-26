import type { Metadata } from "next";
import { Quote } from "lucide-react";
import { DevotionalForm } from "@/components/disciple/devotional-form";
import { DevotionalItem } from "@/components/devotional-item";
import { StreakCard } from "@/components/streak-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { dayKey } from "@/lib/dates";
import { requireUser } from "@/lib/session";
import { getOverview } from "@/lib/services/devotionals";
import { verseOfDay } from "@/lib/verses";

export const metadata: Metadata = { title: "Devocional" };

export default async function DisciplePage() {
  const user = await requireUser("disciple");
  const { today, streak, week, history } = await getOverview(user.id);
  const verse = verseOfDay(dayKey());

  return (
    <>
      <div className="grid gap-6 md:grid-cols-2">
        <StreakCard streak={streak} week={week} />
        <Card className="bg-primary text-primary-foreground">
          <CardContent className="grid h-full content-center gap-2">
            <Quote className="size-6 opacity-60" aria-hidden />
            <blockquote className="text-lg leading-snug font-medium text-balance">{verse.text}</blockquote>
            <p className="text-sm opacity-80">{verse.ref}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Devocional de hoje</CardTitle>
          <CardDescription>
            {today ? "Você já registrou hoje. Pode editar se quiser." : "Marque quando terminar e conte o que Deus falou."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DevotionalForm today={today} />
        </CardContent>
      </Card>

      <section className="grid gap-3">
        <h2 className="font-semibold">Meu diário</h2>
        {history.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Seus devocionais vão aparecer aqui.
          </p>
        ) : (
          history.map((d) => <DevotionalItem key={d.id} devotional={d} />)
        )}
      </section>
    </>
  );
}
