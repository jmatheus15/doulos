import { expect, type Browser, type Page } from "@playwright/test";

/** Senha das contas de demonstração do seed (scripts/seed.mjs). */
export const SEED_PASSWORD = "Teste1234";

export async function login(page: Page, email: string, password = SEED_PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/(discipulo|lider)$/, { timeout: 30_000 }); // passa por "/" antes de ir para a tela inicial
}

/** Outra pessoa em outro aparelho (contexto separado, com o próprio cookie). */
export async function otherDevice(browser: Browser, email: string, viewport?: { width: number; height: number }) {
  const page = await (await browser.newContext({ locale: "pt-BR", timezoneId: "America/Sao_Paulo", ...(viewport && { viewport }) })).newPage();
  await login(page, email);
  return page;
}

/** A barra de abas do celular. */
export const tab = (page: Page, name: string) => page.locator("nav.fixed").getByRole("link", { name });
