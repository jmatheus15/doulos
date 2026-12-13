import { expect, test } from "@playwright/test";
import { login, otherDevice, tab } from "./helpers";

test("líder no celular: abas visíveis, relatório do mês, lição nova na trilha e modo escuro", async ({ page, browser }) => {
  await login(page, "lider@doulos.test");
  // a página não pode ser mais larga que a tela (senão o celular afasta a página e as abas somem)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await tab(page, "Grupo").click();
  await page.getByRole("link", { name: "Relatório do mês" }).click();
  await expect(page.getByRole("heading", { name: "Relatório do mês" })).toBeVisible();
  await expect(page.getByRole("row", { name: /Ana Clara/ })).toBeVisible();
  const csv = await page.request.get("/api/leader/report?format=csv");
  expect(csv.headers()["content-type"]).toContain("text/csv");

  await tab(page, "Trilha").click();
  await page.getByRole("link", { name: "Nova lição em Oração" }).click();
  await page.getByLabel("Título").fill("Jejum e oração");
  await page.getByLabel("Passagem").fill("Mateus 6:16-18");
  await page.getByLabel("Texto da lição").fill("Jesus fala do jejum em segredo.\n\nO jejum abre espaço para Deus.");
  await page.getByLabel("Pergunta para o discípulo responder").fill("Como você pode separar um tempo de jejum?");
  await page.getByRole("button", { name: "Criar lição" }).click();
  await expect(page.getByRole("link", { name: /Jejum e oração/ })).toBeVisible();

  const felipe = await otherDevice(browser, "felipe@doulos.test");
  await tab(felipe, "Trilha").click();
  await felipe.getByRole("link", { name: /Jejum e oração/ }).click();
  await expect(felipe.getByText("O jejum abre espaço para Deus.")).toBeVisible();

  // limpeza: a lição sai da trilha (os outros roteiros contam 12 lições)
  await page.getByRole("link", { name: /Jejum e oração/ }).click();
  page.once("dialog", (d) => d.accept());
  const removed = page.waitForResponse((r) => r.url().includes("/api/leader/trail/lessons/") && r.request().method() === "DELETE");
  await page.getByRole("button", { name: "Apagar lição" }).click();
  expect((await removed).status()).toBe(204);

  await tab(page, "Conta").click();
  await page.getByRole("radio", { name: "Escuro" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.getByRole("radio", { name: "Automático" }).click();
});
