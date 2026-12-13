/** Relatório do mês na tela (ADR 0034), modo escuro (ADR 0036) e texto do editor da trilha (ADR 0033). */
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MonthReport } from "@/components/organisms/month-report";
import { toParagraphs } from "@/components/organisms/trail-lesson-form";
import { WeekSummary } from "@/components/organisms/week-summary";
import { applyTheme, parseTheme } from "@/lib/theme";
import type { MonthlyReport } from "@/types";

const report = (over: Partial<MonthlyReport> = {}): MonthlyReport => ({
  month: "2026-11",
  label: "novembro de 2026",
  days: 30,
  meetings: 4,
  totals: { devotionals: 45, attended: 6, prayersOpened: 3, prayersAnswered: 1, lessons: 2 },
  disciples: [
    { id: "a", name: "<b>Ana</b>", devotionals: 30, attended: 4, prayersOpened: 2, prayersAnswered: 1, lessons: 2 },
    { id: "b", name: "Bruno", devotionals: 15, attended: 2, prayersOpened: 1, prayersAnswered: 0, lessons: 0 },
  ],
  prev: "2026-10",
  next: "2026-12",
  ...over,
});

describe("relatório do mês", () => {
  it("mostra os números do grupo em porcentagem e uma linha por discípulo, com o nome como texto (XSS)", () => {
    const html = renderToStaticMarkup(<MonthReport report={report()} />);
    expect(html).toContain("75%"); // 45 de 60 dias possíveis
    expect(html).toContain("dos dias possíveis");
    expect(html).toContain("em 4 encontros");
    expect(html).toContain("1 respondido no mês");
    expect(html).toContain("&lt;b&gt;Ana&lt;/b&gt;");
    expect(html).not.toContain("<b>Ana");
    expect(html).toContain('href="/lider/discipulos/a"');
  });

  it("sem encontro marcado, presença aparece como traço; grupo vazio explica o que fazer", () => {
    const html = renderToStaticMarkup(<MonthReport report={report({ meetings: 0 })} />);
    expect(html).toContain("nenhum encontro marcado");
    expect(renderToStaticMarkup(<MonthReport report={report({ disciples: [] })} />)).toContain("ainda não tem discípulos");
  });
});

describe("modo escuro", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("só aceita claro ou escuro; qualquer outro valor do cookie segue o aparelho", () => {
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("light")).toBe("light");
    for (const v of [undefined, "", "system", "blue", "dark; path=/"]) expect(parseTheme(v)).toBe("system");
  });

  it("aplica a classe no <html> e guarda o cookie por um ano", () => {
    const classes = new Set(["light"]);
    const doc = { cookie: "", documentElement: { classList: { add: (c: string) => classes.add(c), remove: (...c: string[]) => c.forEach((x) => classes.delete(x)) } } };
    vi.stubGlobal("document", doc);
    applyTheme("dark");
    expect([...classes]).toEqual(["dark"]);
    expect(doc.cookie).toBe("theme=dark; path=/; max-age=31536000; samesite=lax");
    applyTheme("system");
    expect([...classes]).toEqual([]);
  });

  it("a folha de estilos tem a paleta noturna e respeita o tema do aparelho e a escolha", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).toContain("@media (prefers-color-scheme: dark)");
    expect(css).toContain("html:not(.light)");
    expect(css).toMatch(/@variant dark \{[^}]*--background: #12101f/);
  });
});

describe("texto da lição no editor", () => {
  it("linha em branco separa parágrafos; espaços e linhas vazias somem", () => {
    expect(toParagraphs("Primeiro.\n\nSegundo\ncontinua.\n \n\n  Terceiro.  \n")).toEqual(["Primeiro.", "Segundo\ncontinua.", "Terceiro."]);
    expect(toParagraphs("  \n\n ")).toEqual([]);
  });
});

describe("largura no celular", () => {
  it("a tabela só para leitor de tela fica dentro de um div sr-only (tabela com sr-only alargava a página e escondia as abas)", () => {
    const html = renderToStaticMarkup(
      <WeekSummary summary={{ disciples: 2, days: [{ date: "2026-12-13", done: 1 }], thisWeek: 1, lastWeek: 0, ranking: [], missing: [], prayers: { opened: 0, answered: 0 } }} />,
    );
    expect(html).toContain('<div class="sr-only"><table>');
    expect(html).not.toMatch(/<table[^>]*sr-only/);
  });
});
