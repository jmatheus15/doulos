import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { buttonVariants } from "@/components/atoms/ui/button";
import { LessonForm } from "@/components/organisms/lesson-form";
import { requireUser } from "@/lib/session";
import { getLesson } from "@/lib/services/trail";

export const metadata: Metadata = { title: "Lição" };

export default async function LessonPage({ params }: PageProps<"/discipulo/trilha/[slug]">) {
  const user = await requireUser("disciple");
  const lesson = await getLesson(user.id, (await params).slug);
  if (!lesson) notFound();

  return (
    <article className="grid gap-6">
      <div className="flex items-center gap-2">
        <Link href="/discipulo/trilha" className={buttonVariants({ variant: "ghost", size: "icon" })} aria-label="Voltar para a trilha">
          <ArrowLeft aria-hidden />
        </Link>
        <p className="text-sm text-muted-foreground">{lesson.stage}</p>
      </div>

      <header className="grid gap-2">
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance">{lesson.title}</h1>
        {lesson.passage && (
          <p className="flex items-center gap-1.5 font-medium text-primary">
            <BookOpen className="size-4" aria-hidden /> Leia {lesson.passage}
          </p>
        )}
      </header>

      <div className="grid gap-4 font-serif text-[1.0625rem] leading-relaxed">
        {lesson.text.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      <LessonForm lesson={lesson} draftKey={`${user.id}:lesson:${lesson.slug}`} />
    </article>
  );
}
