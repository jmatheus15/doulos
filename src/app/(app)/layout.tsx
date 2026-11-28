import { AppShell } from "@/components/templates/app-shell";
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
    <AppShell homeHref={homeFor(user.role)} links={navByRole[user.role]}>
      {children}
    </AppShell>
  );
}
