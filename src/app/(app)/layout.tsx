import Link from "next/link";
import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { buttonVariants } from "@/components/ui/button";
import { homeFor, requireUser } from "@/lib/session";

const navByRole = {
  disciple: [
    { href: "/discipulo", label: "Devocional" },
    { href: "/discipulo/oracao", label: "Oração" },
  ],
  leader: [{ href: "/lider", label: "Meu grupo" }],
};

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center gap-2 px-4">
          <Logo href={homeFor(user.role)} />
          <nav className="ml-auto flex items-center gap-1" aria-label="Principal">
            {navByRole[user.role].map((l) => (
              <Link key={l.href} href={l.href} className={buttonVariants({ variant: "ghost", size: "sm" })}>
                {l.label}
              </Link>
            ))}
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-3xl gap-6 px-4 py-6">
        <p className="text-sm text-muted-foreground">
          Olá, <span className="font-medium text-foreground">{user.name}</span>
        </p>
        {children}
      </main>
    </>
  );
}
