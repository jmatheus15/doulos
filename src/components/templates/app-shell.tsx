import { AppHeader, type NavLink } from "@/components/organisms/app-header";

/** Esqueleto da área logada: cabeçalho + coluna única estreita (mobile primeiro). */
export function AppShell({ homeHref, links, children }: { homeHref: string; links: NavLink[]; children: React.ReactNode }) {
  return (
    <>
      <AppHeader homeHref={homeHref} links={links} />
      <main className="mx-auto grid w-full max-w-2xl gap-10 px-4 pt-6 pb-16">{children}</main>
    </>
  );
}
