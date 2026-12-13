/**
 * Auditoria de UX e UI do site inteiro (ADR 0048). Rode com `npm run ux:audit`.
 * Passa por todas as telas (público, discípulo e líder) no celular claro, no escuro, com letra grande e no computador,
 * e num grupo de estresse (30 discípulos, nomes enormes, texto sem espaços) e num grupo vazio.
 * Saída em ux-report/: uma captura por tela e metrics.json com largura, alvos pequenos, letras < 12 px,
 * textos cortados, tamanho da página em telas, foco do teclado e o que aparece sem rolar.
 */
import { test, type Browser, type Page } from "@playwright/test";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { mkdirSync, writeFileSync } from "node:fs";
import { SEED_PASSWORD } from "../e2e/helpers";

const OUT = "ux-report";
const metrics: Record<string, unknown>[] = [];
test.setTimeout(900_000);

async function measure(page: Page, variant: string, name: string) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
  const m = await page.evaluate(() => {
    const vw = innerWidth;
    const visible = (e: Element) => {
      const r = e.getBoundingClientRect();
      const st = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && !e.closest(".sr-only");
    };
    const inter = [...document.querySelectorAll("a,button,input,select,textarea,[role=checkbox],[role=radio],[role=tab],summary")].filter(visible);
    const label = (e: Element) => (e.getAttribute("aria-label") || (e as HTMLElement).innerText || e.getAttribute("placeholder") || e.tagName).trim().replace(/\s+/g, " ").slice(0, 32);
    const small = inter
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.height < 32 || r.width < 32;
      })
      .map((e) => `${label(e)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`);
    const tiny = [...document.querySelectorAll("main *")]
      .filter((e) => visible(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12)
      .map((e) => `${(e as HTMLElement).innerText.trim().slice(0, 25)} ${getComputedStyle(e).fontSize}`);
    const clipped = [...document.querySelectorAll(".truncate")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => (e as HTMLElement).innerText.trim().slice(0, 40));
    return {
      overflow: document.documentElement.scrollWidth > vw,
      screens: +(document.documentElement.scrollHeight / innerHeight).toFixed(1),
      h1: document.querySelectorAll("h1").length,
      smallTargets: small.length,
      small: [...new Set(small)].slice(0, 15),
      tiny: [...new Set(tiny)].slice(0, 10),
      clipped: [...new Set(clipped)].slice(0, 10),
    };
  });
  mkdirSync(`${OUT}/${variant}`, { recursive: true });
  await page.screenshot({ path: `${OUT}/${variant}/${name}.png`, fullPage: true });
  metrics.push({ variant, name, ...m });
}

async function session(browser: Browser, email: string | null, variant: string) {
  const desktop = variant === "computador";
  const ctx = await browser.newContext({
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    ...(desktop ? { viewport: { width: 1280, height: 900 } } : { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }),
    colorScheme: variant === "celular-escuro" ? "dark" : "light",
  });
  if (variant === "letra-grande") await ctx.addCookies([{ name: "text", value: "large", url: "http://localhost:3000" }]);
  const page = await ctx.newPage();
  if (email) {
    await page.goto("/login");
    await page.getByLabel("E-mail").fill(email);
    await page.getByLabel("Senha").fill(SEED_PASSWORD);
    await page.getByRole("button", { name: "Entrar" }).click();
    await page.waitForURL(/\/(discipulo|lider)$/, { timeout: 30_000 });
  }
  return page;
}

const long = [
  "Maria Aparecida dos Santos Albuquerque de Oliveira",
  "João",
  "Bartolomeuzinhodasilvasauropereiradesouzacomnomeenorme",
  "Ana",
  "Francisco de Assis Cavalcanti Pernambucano Filho",
];

test.beforeAll(async () => {
  await mongoose.connect("mongodb://127.0.0.1:27999/doulos");
  const db = mongoose.connection.db!;
  const password = await bcrypt.hash(SEED_PASSWORD, 12);
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(now);
  const day = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10);
  await db.collection("users").deleteMany({ email: /@estresse\.test$/ });
  const leader = (
    await db.collection("users").insertOne({ name: "Líder do Grupo Grande de Jovens Adultos", email: "lider@estresse.test", password, role: "leader", inviteCode: "ESTRES26", failedLogins: 0, createdAt: now, updatedAt: now, onboardedAt: now })
  ).insertedId;
  await db.collection("users").insertOne({ name: "Líder Novo", email: "vazio@estresse.test", password, role: "leader", inviteCode: "VAZIO026", failedLogins: 0, createdAt: now, updatedAt: now, onboardedAt: now });
  for (let i = 0; i < 30; i++) {
    const name = i < long.length ? long[i] : `Discípulo Número ${i + 1} Silva`;
    const id = (await db.collection("users").insertOne({ name, email: `d${i}@estresse.test`, password, role: "disciple", leader, failedLogins: 0, createdAt: new Date(now.getTime() - 60 * 864e5), updatedAt: now, onboardedAt: now, ...(i % 7 === 0 && { birthDate: `1990-${today.slice(5)}` }), ...(i % 9 === 0 && { talkRequest: { at: now, note: "Preciso muito conversar sobre uma situação bem difícil na minha família que está acontecendo há semanas" } }) })).insertedId;
    const days = Array.from({ length: 20 }, (_, n) => n).filter((n) => (n + i) % (i % 4 + 2) !== 0 && n > i % 5);
    if (days.length) await db.collection("devotionals").insertMany(days.map((n) => ({ user: id, date: day(n), passage: "Salmos 119:105", reflection: i === 2 ? "Umatextomuitolongosemespaçosparaquebraralinhaequeprecisaquebrarmesmoassim".repeat(3) : "Hoje Deus falou comigo sobre confiar mais e me preocupar menos com o amanhã. ".repeat(i % 3 + 1), private: false, reply: "", amen: false, createdAt: now, updatedAt: now })));
    for (let p = 0; p < 2; p++) await db.collection("prayers").insertOne({ user: id, text: `Pedido ${p + 1}: pela saúde da minha família e pelo trabalho novo que começa no mês que vem`, answered: p === 1 && i % 2 === 0, visibility: p ? "group" : "leader", prayingBy: [], updates: [], createdAt: new Date(now.getTime() - (i + 31) * 864e5), updatedAt: now });
  }
  await mongoose.disconnect();
});

test.afterAll(() => {
  writeFileSync(`${OUT}/metrics.json`, JSON.stringify(metrics, null, 2));
});

const DISCIPLE = ["/discipulo", "/discipulo/diario", "/discipulo/trilha", "/discipulo/trilha/quem-e-jesus", "/discipulo/oracao", "/conta"];
const LEADER = ["/lider", "/lider/grupo", "DETAIL", "/lider/encontro", "/lider/visitas", "/lider/relatorio", "/lider/trilha", "/lider/trilha/nova", "/lider/oracao", "/conta"];
const slug = (p: string) => p.replace(/^\//, "").replace(/\//g, "-") || "inicio";

for (const variant of ["celular", "celular-escuro", "letra-grande", "computador"]) {
  test(`telas: ${variant}`, async ({ browser }) => {
    if (variant === "celular" || variant === "computador") {
      const pub = await session(browser, null, variant);
      for (const p of ["/login", "/cadastro", "/esqueci-senha"]) {
        await pub.goto(p);
        await measure(pub, variant, `publico-${slug(p)}`);
      }
    }
    const ana = await session(browser, "ana@doulos.test", variant);
    for (const p of DISCIPLE) {
      await ana.goto(p);
      await measure(ana, variant, `discipulo-${slug(p)}`);
    }
    const leader = await session(browser, "lider@doulos.test", variant);
    for (const p of LEADER) {
      if (p === "DETAIL") {
        await leader.goto("/lider/grupo");
        await leader.getByRole("link", { name: /Ana Clara/ }).first().click();
        await leader.waitForURL(/discipulos/);
      } else await leader.goto(p);
      await measure(leader, variant, `lider-${p === "DETAIL" ? "ficha" : slug(p)}`);
    }
  });
}

for (const variant of ["celular", "computador"]) {
  test(`estresse: ${variant}`, async ({ browser }) => {
    const big = await session(browser, "lider@estresse.test", variant);
    for (const p of ["/lider", "/lider/grupo", "/lider/encontro", "/lider/visitas", "/lider/relatorio", "/lider/oracao"]) {
      await big.goto(p);
      await measure(big, `estresse-${variant}`, `grande-${slug(p)}`);
    }
    await big.goto("/lider/grupo");
    await big.getByRole("link", { name: /Bartolomeu/ }).first().click();
    await big.waitForURL(/discipulos/);
    await measure(big, `estresse-${variant}`, "grande-ficha-nome-enorme");
    const empty = await session(browser, "vazio@estresse.test", variant);
    for (const p of ["/lider", "/lider/grupo", "/lider/encontro", "/lider/relatorio"]) {
      await empty.goto(p);
      await measure(empty, `estresse-${variant}`, `vazio-${slug(p)}`);
    }
  });
}

test("teclado e dobra", async ({ browser }) => {
  // Foco visível em cada parada do Tab (computador) e o que aparece sem rolar no celular
  const desk = await session(browser, "lider@doulos.test", "computador");
  const noFocus: string[] = [];
  for (const p of ["/lider", "/lider/grupo"]) {
    await desk.goto(p);
    for (let i = 0; i < 45; i++) {
      await desk.keyboard.press("Tab");
      const f = await desk.evaluate(() => {
        const e = document.activeElement as HTMLElement | null;
        if (!e || e === document.body) return null;
        const st = getComputedStyle(e);
        const shown = (st.outlineStyle !== "none" && parseFloat(st.outlineWidth) > 0) || st.boxShadow !== "none";
        return shown ? null : `${e.tagName} ${(e.getAttribute("aria-label") || e.innerText || "").trim().slice(0, 30)}`;
      });
      if (f) noFocus.push(`${p}: ${f}`);
    }
  }
  const phone = await session(browser, "lider@doulos.test", "celular");
  const fold = await phone.evaluate(() => {
    const h = innerHeight;
    const top = (sel: string) => {
      const e = document.querySelector(sel);
      return e ? Math.round(e.getBoundingClientRect().top) : null;
    };
    return { viewport: h, cuidado: top("#cuidado"), responder: top("#responder"), primeiroMensagem: Math.round([...document.querySelectorAll("a")].find((a) => a.textContent?.includes("Mensagem"))?.getBoundingClientRect().top ?? -1) };
  });
  const carla = await session(browser, "carla@doulos.test", "celular");
  const dev = await carla.evaluate(() => {
    const flame = [...document.querySelectorAll("[role=checkbox]")][0]?.getBoundingClientRect();
    const field = document.querySelector("#reflection")?.getBoundingClientRect();
    return { viewport: innerHeight, chama: flame ? Math.round(flame.top) : null, reflexao: field ? Math.round(field.top) : null };
  });
  metrics.push({ variant: "teclado-dobra", noFocus: [...new Set(noFocus)], fold, dev });
});
