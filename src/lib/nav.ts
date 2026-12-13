/** Ícones da navegação, por nome: o layout (servidor) não pode passar componentes para o cliente. */
export type NavIcon = "today" | "diary" | "trail" | "prayer" | "account" | "group" | "report";
export type NavLink = { href: string; label: string; icon: NavIcon };

/** A rota mais longa que casa com o caminho atual é a ativa (/discipulo vs /discipulo/oracao). */
export function activeLink<T extends { href: string }>(links: T[], path: string) {
  return links.filter((l) => path === l.href || path.startsWith(`${l.href}/`)).sort((a, b) => b.href.length - a.href.length)[0];
}
