/** Navegação por abas no celular (ADR 0024): a aba certa fica marcada em cada rota. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { NavLink } from "@/lib/nav";

const nav = vi.hoisted(() => ({ path: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path }));

const { TabBar } = await import("@/components/molecules/tab-bar");
const { activeLink } = await import("@/lib/nav");

const disciple: NavLink[] = [
  { href: "/discipulo", label: "Hoje", icon: "today" },
  { href: "/discipulo/diario", label: "Diário", icon: "diary" },
  { href: "/discipulo/oracao", label: "Oração", icon: "prayer" },
  { href: "/conta", label: "Conta", icon: "account" },
];

describe("aba ativa", () => {
  it.each([
    ["/discipulo", "Hoje"],
    ["/discipulo/diario", "Diário"],
    ["/discipulo/oracao", "Oração"],
    ["/conta", "Conta"],
  ])("%s marca %s (a rota mais longa vence)", (path, label) => {
    expect(activeLink(disciple, path)?.label).toBe(label);
  });

  it("rota fora da navegação não marca nenhuma aba", () => {
    expect(activeLink(disciple, "/discipulos")).toBeUndefined();
  });

  it("a barra marca só a aba atual com aria-current e some no computador", () => {
    nav.path = "/discipulo/diario";
    const html = renderToStaticMarkup(<TabBar links={disciple} />);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="page"[^>]*>.*?Diário/);
    expect(html).toContain("md:hidden");
    expect(html).toContain("safe-area-inset-bottom");
    for (const l of disciple) expect(html).toContain(`href="${l.href}"`);
  });
});
