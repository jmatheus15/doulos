import { expect, test } from "@playwright/test";
import { login, otherDevice, tab } from "./helpers";

test("trilha: a discípula conclui a próxima lição e o líder vê a resposta", async ({ page, browser }) => {
  await login(page, "ana@doulos.test");
  await tab(page, "Trilha").click();
  await expect(page.getByText("2 de 12 lições concluídas")).toBeVisible();
  await page.getByRole("link", { name: /Continue de onde parou/ }).click();
  await expect(page.getByRole("heading", { name: "Nova vida" })).toBeVisible();
  await page.locator("#answer").fill("Percebo mais paciência em casa e quero entregar a ansiedade.");
  await page.getByRole("button", { name: "Concluir lição" }).click();
  await expect(page.getByText("Lição concluída")).toBeVisible();
  await expect(page.getByRole("link", { name: /Próxima lição/ })).toBeVisible();

  const leader = await otherDevice(browser, "lider@doulos.test", { width: 1280, height: 900 });
  await leader.getByRole("link", { name: /Ana Clara/ }).first().click();
  const trail = leader.locator("section").filter({ has: leader.getByRole("heading", { name: "Trilha de discipulado" }) });
  await expect(trail.getByText("3 de 12 lições, na etapa Oração")).toBeVisible();
  await expect(trail.getByText("Percebo mais paciência em casa")).toBeVisible();
});
