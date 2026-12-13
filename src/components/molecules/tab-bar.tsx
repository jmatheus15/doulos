"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartColumn, HandHeart, Route, Sun, UserRound, Users, type LucideIcon } from "lucide-react";
import { activeLink, type NavIcon, type NavLink } from "@/lib/nav";
import { cn } from "@/lib/utils";

const icons: Record<NavIcon, LucideIcon> = { today: Sun, diary: BookOpen, trail: Route, prayer: HandHeart, account: UserRound, group: Users, report: ChartColumn };

/** Navegação por abas no rodapé, só no celular (ADR 0024). No computador, a navegação fica no cabeçalho. */
export function TabBar({ links }: { links: NavLink[] }) {
  const active = activeLink(links, usePathname());
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 print:hidden pb-[env(safe-area-inset-bottom,0px)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${links.length}, minmax(0, 1fr))` }}>
        {links.map((l) => {
          const Icon = icons[l.icon];
          const current = l === active;
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "group flex flex-col items-center gap-0.5 pt-2 pb-1.5 text-xs font-medium touch-manipulation select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  current ? "text-primary" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-150 group-active:scale-95 motion-safe:transition-transform",
                    current ? "bg-secondary" : "group-active:bg-muted",
                  )}
                >
                  <Icon className="size-5" strokeWidth={current ? 2.4 : 2} aria-hidden />
                </span>
                <span className={current ? "font-semibold" : undefined}>{l.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
