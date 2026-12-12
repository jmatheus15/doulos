import { expect, test } from "@playwright/test";
import { login, tab } from "./helpers";

test("discípula registra o devocional, a chama acende e a reflexão vai para o diário", async ({ page }) => {
  await login(page, "carla@doulos.test"); // no seed, Carla ainda não fez hoje
  await expect(page.getByText("Ontem ficou como folga")).toBeVisible();

  await page.getByRole("checkbox", { name: /Marque quando terminar/ }).click();
  await page.getByLabel("O que Deus falou com você?").fill("Deus me lembrou de descansar nele mesmo nos dias corridos.");
  await page.getByRole("button", { name: "Registrar devocional" }).click();
  await expect(page.getByText("Devocional de hoje feito")).toBeVisible();
  await expect(page.getByText("4 dias seguidos")).toBeVisible();

  await tab(page, "Diário").click();
  await expect(page.getByRole("heading", { name: "Meu diário" })).toBeVisible();
  await expect(page.getByText("Deus me lembrou de descansar nele")).toBeVisible();
});
