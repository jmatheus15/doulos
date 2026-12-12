import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("cadastro com convite, boas-vindas uma vez só e baixar meus dados", async ({ page }) => {
  const email = `rute${Date.now()}@doulos.test`;
  await page.goto("/cadastro");
  await page.getByLabel("Nome").fill("Rute Nova");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill("senhaTeste9");
  await page.getByLabel("Código de convite do líder").fill("AMOR2026");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL(/\/login\?cadastro=ok/);
  await login(page, email, "senhaTeste9");

  const welcome = page.getByRole("dialog");
  for (const title of ["Bem-vindo ao Doulos", "Sua sequência", "Oração e trilha"]) {
    await expect(welcome.getByRole("heading", { name: title })).toBeVisible();
    await welcome.getByRole("button", { name: "Próximo" }).click();
  }
  await expect(welcome.getByRole("heading", { name: "Fique por perto" })).toBeVisible();
  // As telas somem na hora; a gravação vai em segundo plano: espera antes de recarregar
  await Promise.all([page.waitForResponse((r) => r.url().endsWith("/api/me") && r.request().method() === "PATCH" && r.ok()), welcome.getByRole("button", { name: "Começar" }).click()]);
  await expect(welcome).toBeHidden();
  await page.reload();
  await expect(page.getByText("Olá, Rute!")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/conta");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Baixar meus dados" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^doulos-meus-dados-\d{4}-\d{2}-\d{2}\.txt$/);
  expect(readFileSync(await download.path(), "utf8")).toContain("- Nome: Rute Nova");
});
