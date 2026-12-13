import { expect, test } from "@playwright/test";
import { login, otherDevice } from "./helpers";

test("Vou no encontro, visitante na presença, jornada e hora do lembrete", async ({ page, browser }) => {
  // O discípulo confirma que vai (ADR 0052) e escolhe a hora do lembrete (ADR 0053)
  const bruno = await otherDevice(browser, "bruno@doulos.test", { width: 412, height: 915 });
  const rsvp = bruno.waitForResponse((r) => r.url().endsWith("/api/meeting/rsvp") && r.request().method() === "PUT");
  await bruno.getByRole("button", { name: "Vou", exact: true }).click();
  expect((await rsvp).status()).toBe(200);
  await expect(bruno.getByRole("button", { name: "Vou", exact: true })).toHaveAttribute("aria-pressed", "true");
  await bruno.goto("/conta");
  await bruno.getByLabel("Hora do lembrete").selectOption("7");
  await expect(bruno.getByText("Lembrete às 7h.")).toBeVisible();
  await bruno.reload();
  await expect(bruno.getByLabel("Hora do lembrete")).toHaveValue("7");

  // A discípula vê a jornada que o líder marcou (ADR 0054)
  const ana = await otherDevice(browser, "ana@doulos.test", { width: 412, height: 915 });
  await ana.goto("/discipulo/trilha");
  const journey = ana.locator("section").filter({ has: ana.getByRole("heading", { name: "Sua jornada" }) });
  await expect(journey.getByRole("listitem").filter({ hasText: "Batismo" })).not.toContainText("Ainda pela frente");
  await expect(journey.getByRole("listitem").filter({ hasText: "Começou a servir" })).toContainText("Ainda pela frente");

  // O líder vê quem vai e marca um visitante novo na mesma lista de presença (ADR 0051)
  await login(page, "lider@doulos.test");
  const next = page.locator("section").filter({ has: page.getByRole("heading", { name: "Próximo encontro" }) });
  await next.locator("summary").click();
  await expect(next.getByText(/Vão:/).locator("..")).toContainText("Bruno Lima");

  const attendance = page.locator("section").filter({ has: page.getByLabel("Nome do visitante novo") });
  await attendance.getByLabel("Nome do visitante novo").fill("Kátia Reis");
  await attendance.getByRole("button", { name: "Adicionar" }).click();
  await expect(attendance.getByRole("checkbox", { name: "Kátia Reis" })).toBeChecked();
  await attendance.getByRole("button", { name: "Salvar encontro" }).click();
  await expect(attendance.getByText("Encontro salvo.")).toBeVisible();

  await page.goto("/lider/visitas");
  await expect(page.getByRole("listitem").filter({ hasText: "Kátia Reis" })).toContainText("Veio 1 vez");
  await bruno.close();
  await ana.close();
});
