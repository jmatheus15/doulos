import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { NavLinks } from "@/components/nav-links";
import { homeFor, requireUser } from "@/lib/session";

const navByRole = {
  disciple: [
    { href: "/discipulo", label: "Hoje" },
    { href: "/discipulo/oracao", label: "Oração" },
  ],
  leader: [
    { href: "/lider", label: "Grupo" },
    { href: "/lider/oracao", label: "Oração" },
  ],
};

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center gap-2 px-4">
          <Logo href={homeFor(user.role)} />
          <nav className="ml-auto flex items-center gap-1" aria-label="Principal">
            <NavLinks links={navByRole[user.role]} />
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-2xl gap-10 px-4 pt-6 pb-16">{children}</main>
    </>
  );
}
