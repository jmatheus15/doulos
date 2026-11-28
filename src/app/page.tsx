import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/atoms/logo";
import { buttonVariants } from "@/components/atoms/ui/button";
import { getCurrentUser, homeFor } from "@/lib/session";
import hero from "@/assets/hero.png";

// É de fato uma sequência (o dia do discípulo e o retorno do líder), por isso os números.
const steps = [
  { title: "Leia e ore", text: "Separe um tempo com a Bíblia. Depois, marque no Doulos que você fez." },
  { title: "Escreva o que Deus falou", text: "Uma frase basta. Se quiser, guarde a reflexão só para você." },
  { title: "Seu líder acompanha", text: "Ele vê quem fez hoje, responde com uma palavra e ora pelos seus pedidos." },
];

export default async function Home() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role));

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-12 px-4 py-8">
      <Logo />
      <section className="grid gap-6">
        {/* Import estático: o Next gera srcset em vários tamanhos, WebP e o blur de carregamento */}
        <Image
          src={hero}
          alt="Bíblia aberta com uma chama acesa diante de um nascer do sol"
          placeholder="blur"
          sizes="(min-width: 672px) 640px, calc(100vw - 32px)"
          preload
          className="h-auto w-full rounded-2xl"
        />
        <h1 className="text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl">Discipulado com constância, um dia de cada vez.</h1>
        <p className="max-w-prose text-lg text-muted-foreground">
          O Doulos ajuda o discípulo a manter o devocional diário e dá ao líder uma visão clara de como cada um está caminhando.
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

      <section aria-labelledby="como" className="grid gap-6">
        <h2 id="como" className="text-2xl font-bold tracking-tight">
          Como funciona
        </h2>
        <ol className="grid gap-6">
          {steps.map((s, i) => (
            <li key={s.title} className="grid grid-cols-[2.5rem_1fr] gap-x-4">
              <span className="row-span-2 flex size-10 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground tabular-nums">
                {i + 1}
              </span>
              <h3 className="text-lg font-semibold">{s.title}</h3>
              <p className="text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
