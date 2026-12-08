"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeLink, type NavLink } from "@/lib/nav";
import { cn } from "@/lib/utils";

/** Links do cabeçalho (computador e tablet). */
export function NavLinks({ links }: { links: NavLink[] }) {
  const active = activeLink(links, usePathname());
  return (
    <>
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={l === active ? "page" : undefined}
          className={cn(
            "rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            l === active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {l.label}
        </Link>
      ))}
    </>
  );
}
