import { expect, test } from "@playwright/test";
import { login, tab } from "./helpers";

test("rascunho volta depois de recarregar, apagar tem Desfazer e a letra pode crescer", async ({ page }) => {
  await login(page, "daniel@doulos.test"); // no seed, Daniel não fez hoje e nenhum outro roteiro usa a conta dele

  // Rascunho (ADR 0037): o texto sobrevive à página recarregada e pode ser descartado
  const reflection = page.getByLabel("O que Deus falou com você?");
  await reflection.fill("Deus me lembrou de descansar nele.");
  await page.reload();
  await expect(reflection).toHaveValue("Deus me lembrou de descansar nele.");
  await page.getByRole("button", { name: "Descartar" }).click();
  await expect(reflection).toHaveValue("");
  await page.reload();
  await expect(reflection).toHaveValue("");

  // Apagar com Desfazer (ADR 0038): some na hora, volta no Desfazer, e só apaga de verdade quando o aviso some
  await tab(page, "Oração").click();
  await page.getByLabel("Novo pedido de oração").fill("Por paciência no trabalho");
  await page.getByRole("button", { name: "Enviar para o líder" }).click();
  const item = page.getByRole("listitem").filter({ hasText: "Por paciência no trabalho" });
  await expect(item).toBeVisible();
  await item.getByRole("button", { name: "Apagar" }).click();
  await expect(item).toBeHidden();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(item).toBeVisible();

  const removed = page.waitForResponse((r) => r.url().includes("/api/prayers/") && r.request().method() === "DELETE");
  await item.getByRole("button", { name: "Apagar" }).click();
  await page.getByRole("button", { name: "Fechar aviso" }).click();
  expect((await removed).status()).toBe(204);
  await page.reload();
  await expect(item).toHaveCount(0);

  // Letra grande (ADR 0039): vale depois de recarregar, vinda do servidor
  await tab(page, "Conta").click();
  await page.getByRole("radio", { name: "Grande" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\btext-large\b/);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe("18px");
  for (const path of ["/discipulo", "/discipulo/oracao", "/conta"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true); // letra maior não pode alargar a página
  }
  await page.getByRole("radio", { name: "Normal" }).click();
  await expect(page.locator("html")).not.toHaveClass(/\btext-large\b/);
});
