import { TabBar } from "@/components/molecules/tab-bar";
import { AppHeader } from "@/components/organisms/app-header";
import type { NavLink } from "@/lib/nav";

/** Esqueleto da área logada: cabeçalho, coluna única estreita (mobile primeiro) e abas no rodapé do celular. */
export function AppShell({ homeHref, links, children }: { homeHref: string; links: NavLink[]; children: React.ReactNode }) {
  return (
    <>
      <AppHeader homeHref={homeHref} links={links} />
      {/* No celular, o fim da página fica acima da barra de abas (e da faixa do gesto de início do iPhone) */}
      <main className="mx-auto grid w-full max-w-2xl gap-10 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:pb-16">{children}</main>
      <TabBar links={links} />
    </>
  );
}
