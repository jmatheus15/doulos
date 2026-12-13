import { expect, test } from "@playwright/test";
import { login, otherDevice } from "./helpers";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false }); // o líder usa o computador

test("acompanhamento: pedido de conversa, caixa Para responder, jornada, próximo passo e pauta", async ({ page, browser }) => {
  // A discípula pede conversa no celular (ADR 0042)
  const elisa = await otherDevice(browser, "elisa@doulos.test", { width: 412, height: 915 });
  await elisa.getByRole("button", { name: /Quero conversar com/ }).click();
  await elisa.getByLabel("Quer deixar um recado? (opcional)").fill("Pode ser depois do culto?");
  await elisa.getByRole("button", { name: /Avisar/ }).click();
  await expect(elisa.getByText(/já sabe que você quer conversar/)).toBeVisible();

  // O líder vê primeiro quem pediu conversa, com o recado
  await login(page, "lider@doulos.test");
  const care = page.locator("section").filter({ has: page.getByRole("heading", { name: "Precisam de você" }) });
  const first = care.getByRole("listitem").first();
  await expect(first).toContainText("Elisa Martins");
  await expect(first).toContainText("Pode ser depois do culto?");

  // Caixa Para responder (ADR 0041): resposta rápida tira o item; Visto também
  const inbox = page.locator("section").filter({ has: page.getByRole("heading", { name: /Para responder/ }) });
  const count = async () => Number((await inbox.getByRole("heading").first().textContent())?.match(/\d+/)?.[0] ?? 0);
  const before = await count();
  await inbox.getByRole("button", { name: "Responder" }).first().click();
  const open = inbox.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Enviar resposta" }) }); // só o cartão aberto tem
  await open.getByRole("button", { name: "Estou orando por você nisso." }).click();
  await expect(open.getByLabel("Resposta ao discípulo")).toHaveValue("Estou orando por você nisso.");
  await open.getByRole("button", { name: "Enviar resposta" }).click();
  await expect.poll(count).toBe(before - 1);
  await inbox.getByRole("button", { name: /como visto/ }).first().click();
  await expect.poll(count).toBe(before - 2);

  // Conversa resolvida
  await first.getByRole("button", { name: "Já conversamos" }).click();
  await expect(care.getByText("Pode ser depois do culto?")).toHaveCount(0);

  // Ficha: jornada e próximo passo com data (ADR 0043 e 0044)
  await page.getByRole("link", { name: /Elisa Martins/ }).first().click();
  const today = await page.evaluate(() => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()));
  await page.getByLabel("Batismo").fill(today);
  await page.locator("form").filter({ has: page.getByLabel("Batismo") }).getByRole("button", { name: "Salvar" }).click();
  const timeline = page.locator("section").filter({ has: page.getByRole("heading", { name: "Linha do tempo" }) });
  await expect(timeline.getByText("Batismo")).toBeVisible();
  await page.getByLabel("Nova anotação").fill("Perguntar como foi a conversa com a família");
  await page.getByLabel("Voltar a falar em (opcional)").fill(today);
  await page.getByRole("button", { name: "Salvar anotação" }).click();
  await expect(page.getByText(/Voltar a falar em/).first()).toBeVisible();

  // O próximo passo aparece em Hoje e sai ao ser feito
  await page.getByRole("link", { name: "Hoje", exact: true }).click();
  const steps = page.locator("section").filter({ has: page.getByRole("heading", { name: "Próximos passos" }) });
  await expect(steps.getByText("Perguntar como foi a conversa com a família")).toBeVisible();
  await Promise.all([page.waitForResponse((r) => r.url().includes("/notes/") && r.request().method() === "PATCH" && r.ok()), steps.getByRole("checkbox").first().click()]);
  await page.reload();
  await expect(page.getByText("Perguntar como foi a conversa com a família")).toHaveCount(0);

  // Pauta do encontro (ADR 0045) e tendência do grupo (ADR 0047)
  await page.getByRole("link", { name: "Ver a pauta" }).click();
  await expect(page.getByRole("heading", { name: "Pauta do encontro" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Para orar juntos" })).toBeVisible();
  await page.goto("/lider/grupo");
  const trend = page.locator("section").filter({ has: page.getByRole("heading", { name: "Últimas 12 semanas" }) });
  await trend.getByText("Ver os números em tabela").click();
  await expect(trend.getByRole("rowheader")).toHaveCount(12);
});
