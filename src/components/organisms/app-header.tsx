import { Logo } from "@/components/atoms/logo";
import { LogoutButton } from "@/components/atoms/logout-button";
import { NavLinks } from "@/components/molecules/nav-links";

export type NavLink = { href: string; label: string };

/** Cabeçalho fixo da área logada: logo, navegação com a página atual marcada e sair. */
export function AppHeader({ homeHref, links }: { homeHref: string; links: NavLink[] }) {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-2xl items-center gap-2 px-4">
        <Logo href={homeHref} />
        <nav className="ml-auto flex items-center gap-1" aria-label="Principal">
          <NavLinks links={links} />
          <LogoutButton />
        </nav>
      </div>
    </header>
  );
}
