/** Aparência escolhida em Minha conta, guardada num cookie por aparelho e posta no <html> pelo servidor (sem piscar). */

/** Tema (ADR 0036). "system" segue o aparelho. */
export type Theme = "system" | "light" | "dark";
export const THEME_COOKIE = "theme";
export const THEME_COLORS = { light: "#f7f6fb", dark: "#12101f" }; // = --background (barra de status do celular)

export const parseTheme = (value: string | undefined): Theme => (value === "light" || value === "dark" ? value : "system");

/** Tamanho da letra (ADR 0039). "large" aumenta a fonte base; como tudo é medido em rem, o app inteiro cresce junto. */
export type TextSize = "normal" | "large";
export const TEXT_SIZE_COOKIE = "text";
export const TEXT_SIZE_CLASS = "text-large";

export const parseTextSize = (value: string | undefined): TextSize => (value === "large" ? value : "normal");

const save = (cookie: string, value: string) => {
  document.cookie = `${cookie}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
};

/** No navegador: guarda a escolha por um ano e aplica na hora no <html>. */
export function applyTheme(theme: Theme) {
  save(THEME_COOKIE, theme);
  document.documentElement.classList.remove("light", "dark");
  if (theme !== "system") document.documentElement.classList.add(theme);
}

export function applyTextSize(size: TextSize) {
  save(TEXT_SIZE_COOKIE, size);
  document.documentElement.classList.toggle(TEXT_SIZE_CLASS, size === "large");
}
