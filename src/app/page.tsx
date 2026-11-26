import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, Flame, HandHeart, Users } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser, homeFor } from "@/lib/session";
import hero from "@/assets/hero.png";

const features = [
  { icon: BookOpen, title: "Devocional diário", text: "Marque que fez e registre o que Deus falou com você." },
  { icon: Flame, title: "Sequência (streak)", text: "Veja quantos dias seguidos você está firme na Palavra." },
  { icon: HandHeart, title: "Pedidos de oração", text: "Compartilhe pedidos e marque quando Deus responder." },
  { icon: Users, title: "Painel do líder", text: "O líder vê quem já fez o devocional hoje e acompanha cada um." },
];

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 px-4 py-10">
      <Logo />
      {/* Import estático: o Next gera srcset em vários tamanhos, WebP/AVIF e o blur de carregamento */}
      <Image
        src={hero}
        alt="Bíblia aberta com uma chama acesa diante de um nascer do sol"
        placeholder="blur"
        sizes="(min-width: 768px) 736px, calc(100vw - 32px)"
        preload
        className="h-auto w-full rounded-2xl border shadow-sm"
      />
      <section className="grid gap-4">
        <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">Discipulado com constância, um dia de cada vez.</h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Doulos ajuda discípulos a manter o devocional diário e dá ao líder uma visão clara de como cada um está caminhando.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/cadastro" className={buttonVariants({ size: "lg" })}>
            Criar conta
          </Link>
          <Link href="/login" className={buttonVariants({ size: "lg", variant: "outline" })}>
            Entrar
          </Link>
        </div>
      </section>
      <ul className="grid gap-4 sm:grid-cols-2">
        {features.map((f) => (
          <li key={f.title} className="rounded-xl border bg-card p-5">
            <f.icon className="mb-3 size-6 text-primary" aria-hidden />
            <h2 className="font-semibold">{f.title}</h2>
            <p className="text-sm text-muted-foreground">{f.text}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
