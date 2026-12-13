import { expect, test } from "@playwright/test";
import { login, otherDevice } from "./helpers";

test("encontros fixos e visitas: cancelar uma semana, visitante e visita às casas", async ({ page, browser }) => {
  // O seed tem a "Célula" fixa; a discípula vê o próximo com o nome (ADR 0049)
  const ana = await otherDevice(browser, "ana@doulos.test", { width: 412, height: 915 });
  const card = ana.getByText(/Próximo encontro: Célula/);
  await expect(card).toBeVisible();
  const first = await ana.locator("p", { hasText: /, às 19:30$/ }).first().textContent();

  // O líder avisa que na primeira data não vai ter: depois de recarregar, continua cancelado
  await login(page, "lider@doulos.test");
  await page.goto("/lider/grupo");
  const skip = page.getByRole("button", { name: "Não vai ter" }).first();
  const saved = page.waitForResponse((r) => r.url().includes("/skips") && r.request().method() === "PUT");
  await skip.click();
  expect((await saved).status()).toBe(200);
  await page.reload();
  await expect(page.getByRole("button", { name: "Vai ter sim" })).toHaveCount(1);

  // Para a discípula, o próximo encontro passa para a semana seguinte
  await ana.reload();
  await expect(ana.locator("p", { hasText: /, às 19:30$/ }).first()).not.toHaveText(first!);

  // Visitante: registra, aparece no Hoje e sai de lá com "Já falei" (ADR 0050)
  await page.goto("/lider/visitas");
  await page.getByRole("button", { name: "Novo visitante" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Igor Teixeira");
  await page.getByLabel("Quem convidou (opcional)").fill("Ana Clara");
  await page.getByRole("button", { name: "Salvar visitante" }).click();
  const igor = page.getByRole("listitem").filter({ hasText: "Igor Teixeira" });
  await expect(igor).toContainText("Convidado por Ana Clara");
  await expect(igor.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);

  await page.goto("/lider");
  const visits = page.locator("section").filter({ has: page.getByRole("heading", { name: "Visitas", exact: true }) });
  const igorToday = visits.getByRole("listitem").filter({ hasText: "Igor Teixeira" });
  const contacted = page.waitForResponse((r) => r.url().includes("/api/leader/visitors/") && r.request().method() === "PATCH");
  await igorToday.getByRole("button", { name: "Já falei" }).click();
  await contacted;
  await page.reload();
  await expect(visits.getByText("Igor Teixeira")).toHaveCount(0);

  // Visita às casas: marcar para a Carla a partir da lista de quem está sem visita
  await page.goto("/lider/visitas");
  await page.getByRole("button", { name: "Marcar visita para Carla Souza" }).click();
  await expect(page.getByLabel("Quem").locator("option:checked")).toHaveText("Carla Souza");
  const tomorrow = await page.evaluate(() => {
    const d = new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date())}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  await page.getByLabel("Dia", { exact: true }).fill(tomorrow);
  await page.getByLabel("Horário (opcional)").fill("19:00");
  await page.getByRole("button", { name: "Agendar visita" }).click();
  await expect(page.getByText("Visita a Carla na agenda.")).toBeVisible();

  await page.goto("/lider");
  await expect(visits.getByRole("link", { name: "Visita a Carla Souza" })).toBeVisible();
  await expect(visits).toContainText("Amanhã, às 19:00");
  await ana.close();
});
