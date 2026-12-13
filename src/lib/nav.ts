/** Ícones da navegação, por nome: o layout (servidor) não pode passar componentes para o cliente. */
export type NavIcon = "today" | "diary" | "trail" | "prayer" | "account" | "group" | "report";
/** `also`: outras rotas que pertencem à aba (a ficha do discípulo e o relatório ficam na aba Grupo). */
export type NavLink = { href: string; label: string; icon: NavIcon; also?: string[] };

/** A rota mais longa que casa com o caminho atual é a ativa (/discipulo vs /discipulo/oracao). */
export function activeLink<T extends { href: string; also?: string[] }>(links: T[], path: string) {
  const match = (l: T) => Math.max(...[l.href, ...(l.also ?? [])].map((p) => (path === p || path.startsWith(`${p}/`) ? p.length : -1)));
  return links.filter((l) => match(l) >= 0).sort((a, b) => match(b) - match(a))[0];
}
