/** Presença e plano de leitura na tela (ADR 0029). */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GroupReading } from "@/components/molecules/group-reading";
import { AttendanceHistory } from "@/components/organisms/attendance-history";

describe("histórico de presença", () => {
  it("conta os encontros e marca presente e ausente (também para leitor de tela)", () => {
    const html = renderToStaticMarkup(
      <AttendanceHistory
        attendance={[
          { date: "2026-12-12", present: true },
          { date: "2026-12-05", present: false },
          { date: "2026-11-28", present: true },
        ]}
      />,
    );
    expect(html).toContain("<strong");
    expect(html).toMatch(/Esteve em .*2.* dos últimos 3 encontros/);
    expect(html.match(/presente/g)).toHaveLength(2);
    expect(html).toContain("ausente");
  });

  it("sem encontros marcados", () => {
    expect(renderToStaticMarkup(<AttendanceHistory attendance={[]} />)).toContain("Nenhum encontro com presença marcada ainda.");
  });
});

describe("plano de leitura no cartão", () => {
  it("mostra o dia do plano e o capítulo", () => {
    const html = renderToStaticMarkup(<GroupReading reading={{ passage: "João 3", note: "", since: "2026-12-10", plan: { book: "João", day: 3, total: 21 } }} />);
    expect(html).toContain("Leitura do grupo, dia 3 de 21");
    expect(html).toContain("João 3");
  });
});
