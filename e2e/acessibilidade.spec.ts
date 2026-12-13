import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { login } from "./helpers";

/**
 * Revisão automática de acessibilidade (ADR 0040): o axe confere cada tela nas regras WCAG 2.2 A e AA
 * (contraste, nomes de botões e campos, rótulos, estrutura, ARIA), no tema claro e no escuro.
 */
const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function audit(page: Page, paths: string[]) {
  const problems: string[] = [];
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const path of paths) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
      for (const v of violations) problems.push(`${path} [${colorScheme}] ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    }
  }
  return problems;
}

/** Links da página que levam a telas de detalhe (lição, discípulo), para auditar também uma delas. */
const firstHref = (page: Page, prefix: string) => page.locator(`main a[href^="${prefix}"]`).first().getAttribute("href");

test("telas públicas passam na revisão de acessibilidade", async ({ page }) => {
  expect(await audit(page, ["/login", "/cadastro", "/esqueci-senha"])).toEqual([]);
});

test("telas do discípulo passam na revisão de acessibilidade", async ({ page }) => {
  await login(page, "ana@doulos.test");
  await page.goto("/discipulo/trilha");
  const lesson = (await firstHref(page, "/discipulo/trilha/"))!;
  expect(await audit(page, ["/discipulo", "/discipulo/diario", "/discipulo/trilha", lesson, "/discipulo/oracao", "/conta"])).toEqual([]);
});

test("telas do líder passam na revisão de acessibilidade", async ({ page }) => {
  await login(page, "lider@doulos.test");
  const disciple = (await firstHref(page, "/lider/discipulos/"))!;
  expect(await audit(page, ["/lider", "/lider/grupo", disciple, "/lider/encontro", "/lider/visitas", "/lider/relatorio", "/lider/trilha", "/lider/trilha/nova", "/lider/oracao", "/conta"])).toEqual([]);
});
