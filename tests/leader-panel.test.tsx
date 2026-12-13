/** Painel do líder (ADR 0025): gráfico da semana. Motivos de cuidado e WhatsApp: leader-care-ui.test.tsx (ADR 0042). */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { WeekSummary } from "@/components/organisms/week-summary";
import { addDays, dayKey } from "@/lib/dates";
import type { WeeklySummary } from "@/types";

const today = dayKey();
const summary: WeeklySummary = {
  disciples: 4,
  days: Array.from({ length: 7 }, (_, i) => ({ date: addDays(today, i - 6), done: [4, 2, 0, 1, 3, 4, 2][i] })),
  thisWeek: 16,
  lastWeek: 11,
  ranking: [
    { id: "1", name: "Ana", thisWeek: 6, lastWeek: 4 },
    { id: "2", name: "<script>alert(1)</script>", thisWeek: 1, lastWeek: 3 },
  ],
  missing: [],
  prayers: { opened: 3, answered: 1 },
};

describe("resumo da semana na tela", () => {
  it("barra cheia = grupo inteiro; valores em texto e numa tabela para leitor de tela", () => {
    const html = renderToStaticMarkup(<WeekSummary summary={summary} />);
    expect(html).toContain("height:100%"); // 4 de 4
    expect(html).toContain("height:50%"); // 2 de 4
    expect(html).toContain("height:0%");
    expect(html.match(/<tr>/g)).toHaveLength(8); // cabeçalho + 7 dias
    expect(html).toContain("+5 em relação à semana anterior");
    expect(html).toContain("Hoje");
  });

  it("nome malicioso aparece como texto (XSS)", () => {
    const html = renderToStaticMarkup(<WeekSummary summary={summary} />);
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("semana igual à anterior não mostra sinal", () => {
    const html = renderToStaticMarkup(<WeekSummary summary={{ ...summary, lastWeek: 16 }} />);
    expect(html).toContain("igual à semana anterior");
  });
});
