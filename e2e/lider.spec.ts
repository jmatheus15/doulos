import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false }); // o líder usa o computador

test("líder: quem precisa de atenção, encontro de hoje, presença e plano de leitura", async ({ page }) => {
  await login(page, "lider@doulos.test");
  const attention = page.locator("section").filter({ has: page.getByRole("heading", { name: "Precisam de você" }) });
  await expect(attention.getByText("Daniel Rocha")).toBeVisible();
  const daniel = attention.getByRole("listitem").filter({ hasText: "Daniel Rocha" });
  await expect(daniel.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);

  // Encontro hoje (marcado na aba Grupo) libera a lista de presença e o registro em Hoje
  const today = await page.evaluate(() => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()));
  await page.getByRole("link", { name: "Grupo", exact: true }).click();
  await page.locator("#meeting-date").fill(today); // encontro extra (ADR 0049): o seed só tem a Célula fixa
  await page.locator("#meeting-place").fill("Casa do Pr. Marcos");
  await page.getByRole("button", { name: "Salvar encontro" }).click();
  await expect(page.getByText("Encontro marcado")).toBeVisible();
  await page.getByRole("link", { name: "Hoje", exact: true }).click();
  const attendance = page.locator("section").filter({ has: page.getByRole("heading", { name: "Encontro de hoje" }) });
  await attendance.getByText("Elisa Martins").click();
  await attendance.getByLabel("O que estudamos e decidimos (opcional)").fill("Estudamos João 15 e combinamos o retiro.");
  await attendance.getByRole("button", { name: "Salvar encontro" }).click();
  await expect(attendance.getByText("Encontro salvo.")).toBeVisible();

  // Plano de leitura: um capítulo por dia (aba Grupo)
  await page.getByRole("link", { name: "Grupo", exact: true }).click();
  const reading = page.locator("section").filter({ has: page.getByRole("heading", { name: "Leitura do grupo" }) });
  await reading.getByRole("radio", { name: /Um livro/ }).click();
  await reading.locator("#reading-book").selectOption("Filipenses");
  await reading.getByRole("button", { name: "Salvar leitura" }).click();
  await expect(reading.getByText("Leitura salva")).toBeVisible(); // gravou; agora pode recarregar
  await page.reload();
  await expect(page.getByText("Hoje é o dia 1 de 4: Filipenses 1.")).toBeVisible();

  await page.getByRole("link", { name: /Elisa Martins/ }).first().click();
  await expect(page.locator("section").filter({ has: page.getByRole("heading", { name: "Encontros" }) }).getByText("presente").first()).toBeAttached();
});
