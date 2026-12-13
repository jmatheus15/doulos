import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/atoms/ui/button";
import { SectionHeader } from "@/components/molecules/section-header";
import { TrailLessonForm } from "@/components/organisms/trail-lesson-form";
import { requireUser } from "@/lib/session";
import { getTrailEditor } from "@/lib/services/trail";

export const metadata: Metadata = { title: "Editar lição" };

export default async function EditLessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser("leader");
  const { slug } = await params;
  const { stages } = await getTrailEditor(user.id);
  const stage = stages.find((s) => s.lessons.some((l) => l.slug === slug));
  if (!stage) notFound();
  const lesson = stage.lessons.find((l) => l.slug === slug)!;

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-6">
      <div className="flex items-center gap-2">
        <Link href="/lider/trilha" className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Voltar para a trilha do grupo">
          <ArrowLeft aria-hidden />
        </Link>
        <p className="text-sm text-muted-foreground">{stage.title}</p>
      </div>
      <SectionHeader
        level={1}
        title={lesson.custom ? "Editar lição nova" : "Adaptar lição"}
        description={lesson.custom ? "Esta lição foi criada por você." : "Lição original da trilha. O que você mudar vale só para o seu grupo, e dá para voltar ao original."}
      />
      <TrailLessonForm lesson={lesson} stages={stages} />
    </div>
  );
}
