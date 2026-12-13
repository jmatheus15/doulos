import { Logo } from "@/components/atoms/logo";
import { LogoutButton } from "@/components/atoms/logout-button";
import { NavLinks } from "@/components/molecules/nav-links";
import type { NavLink } from "@/lib/nav";

/**
 * Cabeçalho fixo da área logada. No computador: logo, navegação e sair.
 * No celular: só o logo; a navegação vai para as abas do rodapé e "Sair" fica em Minha conta (ADR 0024).
 */
export function AppHeader({ homeHref, links, wide = false }: { homeHref: string; links: NavLink[]; wide?: boolean }) {
  return (
    <header className="sticky top-0 z-10 border-b print:hidden bg-background/90 pt-[env(safe-area-inset-top,0px)] backdrop-blur">
      <div className={`mx-auto flex h-14 w-full max-w-2xl items-center gap-2 px-4 ${wide ? "lg:max-w-6xl" : ""}`}>
        <Logo href={homeHref} />
        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Principal">
          <NavLinks links={links} />
          <LogoutButton />
        </nav>
      </div>
    </header>
  );
}
