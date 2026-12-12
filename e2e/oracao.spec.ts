import { expect, test } from "@playwright/test";
import { login, otherDevice, tab } from "./helpers";

test("pedido para o grupo: um irmão ora, a autora atualiza e ele vê a atualização", async ({ page, browser }) => {
  await login(page, "felipe@doulos.test");
  await tab(page, "Oração").click();
  await page.getByLabel("Novo pedido de oração").fill("Por sabedoria na escolha da faculdade");
  await page.getByText("Todo o grupo", { exact: true }).click();
  await page.getByRole("button", { name: "Compartilhar com o grupo" }).click();
  await expect(page.getByText("Por sabedoria na escolha da faculdade").first()).toBeVisible();

  const bruno = await otherDevice(browser, "bruno@doulos.test");
  await bruno.goto("/discipulo/oracao");
  const card = bruno.getByRole("listitem").filter({ hasText: "Por sabedoria na escolha da faculdade" });
  // O botão muda na hora (otimista); espera o servidor gravar antes de olhar do lado da autora
  await Promise.all([bruno.waitForResponse((r) => r.url().endsWith("/praying") && r.ok()), card.getByRole("button", { name: "Estou orando" }).click()]);
  await expect(card.getByRole("button", { name: "Orando" })).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  const mine = page.getByRole("listitem").filter({ hasText: "Por sabedoria na escolha da faculdade" });
  await expect(mine.getByText("Bruno Lima está orando por você")).toBeVisible();
  await mine.getByRole("button", { name: "Atualizar" }).click();
  await mine.getByLabel("Como está este pedido?").fill("Fui aprovado na primeira opção!");
  await Promise.all([page.waitForResponse((r) => r.url().endsWith("/updates") && r.status() === 201), mine.getByRole("button", { name: "Enviar atualização" }).click()]);
  await expect(mine.getByText("Fui aprovado na primeira opção!")).toBeVisible();

  await bruno.goto("/discipulo/oracao");
  await expect(card.getByText("Fui aprovado na primeira opção!")).toBeVisible();
});
