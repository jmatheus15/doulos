/** Fase 3 na tela (ADR 0020 e 0021): folga, marcos, calendário e leitura do grupo. */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GroupReading } from "@/components/molecules/group-reading";
import { StreakCard } from "@/components/organisms/streak-card";
import { YearCalendar } from "@/components/organisms/year-calendar";
import { addDays, computeStreak, dayKey, lastDays, yearDays } from "@/lib/dates";

const today = dayKey();
const ago = (n: number) => addDays(today, -n);

describe("cartão de constância", () => {
  it("marca a folga de ontem e avisa o discípulo", () => {
    const keys = [ago(2), ago(3), ago(4)];
    const html = renderToStaticMarkup(<StreakCard streak={computeStreak(keys)} week={lastDays(keys, 7)} />);
    expect(html).toContain(`${ago(1)}: folga`);
    expect(html).toContain("Ontem ficou como folga");
    expect(html).toContain("Faltam <strong");
  });

  it("acende os marcos alcançados pela maior sequência e celebra o dia do marco", () => {
    const keys = Array.from({ length: 30 }, (_, i) => ago(i));
    const html = renderToStaticMarkup(<StreakCard streak={computeStreak(keys)} week={lastDays(keys, 7)} />);
    expect(html.match(/\(alcançado\)/g)).toHaveLength(2); // 7 e 30
    expect(html.match(/\(ainda não\)/g)).toHaveLength(2); // 100 e 365
    expect(html).toContain("Você chegou a 30 dias seguidos!");
  });
});

describe("calendário do ano", () => {
  it("resume o total e desenha uma coluna por semana", () => {
    const keys = [today, ago(1), ago(10)];
    const days = yearDays(keys);
    const html = renderToStaticMarkup(<YearCalendar days={days} />);
    expect(html).toContain('aria-label="3 devocionais nos últimos 12 meses"');
    expect(html.match(/grid-rows-\[1rem_repeat\(7,0\.75rem\)\]/g)).toHaveLength(53);
  });
});

describe("leitura do grupo", () => {
  it("passagem e recado maliciosos aparecem como texto (XSS)", () => {
    const payload = `<img src=x onerror="alert(1)">`;
    const html = renderToStaticMarkup(<GroupReading reading={{ passage: payload, note: `<script>alert(1)</script>`, since: today, plan: null }} />);
    expect(html).not.toMatch(/<img|<script/i);
    expect(html).toContain("&lt;img");
    expect(html).toContain("definida hoje");
  });
});
