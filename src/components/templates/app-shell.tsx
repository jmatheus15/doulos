import { TabBar } from "@/components/molecules/tab-bar";
import { AppHeader } from "@/components/organisms/app-header";
import { Toaster } from "@/components/organisms/toaster";
import type { NavLink } from "@/lib/nav";

/** Esqueleto da área logada: cabeçalho, coluna única estreita (mobile primeiro) e abas no rodapé do celular. */
/** `wide`: o líder usa o computador, então a área vai até 72 rem a partir de 1024 px (ADR 0025). */
export function AppShell({ homeHref, links, wide = false, children }: { homeHref: string; links: NavLink[]; wide?: boolean; children: React.ReactNode }) {
  return (
    <>
      <AppHeader homeHref={homeHref} links={links} wide={wide} />
      {/* No celular, o fim da página fica acima da barra de abas (e da faixa do gesto de início do iPhone) */}
      <main className={`mx-auto grid w-full max-w-2xl gap-10 ${wide ? "lg:max-w-6xl" : ""} px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:pb-16`}>{children}</main>
      <Toaster />
      <TabBar links={links} />
    </>
  );
}
