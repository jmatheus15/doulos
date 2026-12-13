/** Tema escolhido em Minha conta (ADR 0036). "system" segue o aparelho. Guardado num cookie, por aparelho. */
export type Theme = "system" | "light" | "dark";
export const THEME_COOKIE = "theme";
export const THEME_COLORS = { light: "#f7f6fb", dark: "#12101f" }; // = --background (barra de status do celular)

export const parseTheme = (value: string | undefined): Theme => (value === "light" || value === "dark" ? value : "system");

/** No navegador: guarda a escolha por um ano e aplica na hora no <html>. */
export function applyTheme(theme: Theme) {
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  document.documentElement.classList.remove("light", "dark");
  if (theme !== "system") document.documentElement.classList.add(theme);
}
