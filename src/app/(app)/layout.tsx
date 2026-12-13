import type { NavLink } from "@/lib/nav";
import { AppShell } from "@/components/templates/app-shell";
import { homeFor, requireUser } from "@/lib/session";

const navByRole: Record<"disciple" | "leader", NavLink[]> = {
  disciple: [
    { href: "/discipulo", label: "Hoje", icon: "today" },
    { href: "/discipulo/diario", label: "Diário", icon: "diary" },
    { href: "/discipulo/trilha", label: "Trilha", icon: "trail" },
    { href: "/discipulo/oracao", label: "Oração", icon: "prayer" },
    { href: "/conta", label: "Conta", icon: "account" },
  ],
  leader: [
    // Hoje: só o que pede ação; Grupo: números, lista e ajustes do grupo (ADR 0047)
    { href: "/lider", label: "Hoje", icon: "today" },
    { href: "/lider/grupo", label: "Grupo", icon: "group", also: ["/lider/discipulos", "/lider/relatorio", "/lider/visitas"] },
    { href: "/lider/oracao", label: "Oração", icon: "prayer" },
    { href: "/lider/trilha", label: "Trilha", icon: "trail" },
    { href: "/conta", label: "Conta", icon: "account" },
  ],
};

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <AppShell homeHref={homeFor(user.role)} links={navByRole[user.role]} wide={user.role === "leader"}>
      {children}
    </AppShell>
  );
}
