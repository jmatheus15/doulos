import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/atoms/ui/button";
import { SectionHeader } from "@/components/molecules/section-header";
import { TrailLessonForm } from "@/components/organisms/trail-lesson-form";
import { requireUser } from "@/lib/session";
import { TRAIL } from "@/lib/trail";

export const metadata: Metadata = { title: "Nova lição" };

export default async function NewLessonPage({ searchParams }: { searchParams: Promise<{ etapa?: string | string[] }> }) {
  await requireUser("leader");
  const { etapa } = await searchParams;
  const stages = TRAIL.map((s) => ({ id: s.id, title: s.title }));
  const stage = stages.find((s) => s.id === etapa)?.id;

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6">
      <Link href="/lider/trilha" className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Voltar para a trilha do grupo">
        <ArrowLeft aria-hidden />
      </Link>
      <SectionHeader level={1} title="Nova lição" description="Ela aparece para todo o grupo, no fim da etapa escolhida." />
      <TrailLessonForm stages={stages} defaultStage={stage} />
    </div>
  );
}
