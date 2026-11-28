import { describe, expect, it } from "vitest";
import { addDays, computeStreak, dayKey, formatDay, formatLongDay, lastDays, sinceLabel } from "@/lib/dates";
import { verseOfDay } from "@/lib/verses";

describe("datas e streak", () => {
  it("addDays atravessa virada de mês e ano", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("dayKey usa o fuso de Brasília (01:00 UTC ainda é o dia anterior)", () => {
    expect(dayKey(new Date("2026-11-27T01:00:00Z"))).toBe("2026-11-26");
  });

  it("streak conta dias seguidos até hoje", () => {
    const s = computeStreak(["2026-11-24", "2026-11-25", "2026-11-26"], "2026-11-26");
    expect(s).toEqual({ current: 3, longest: 3, total: 3, doneToday: true });
  });

  it("streak continua viva se fez ontem mas ainda não hoje", () => {
    expect(computeStreak(["2026-11-24", "2026-11-25"], "2026-11-26").current).toBe(2);
  });

  it("streak zera quando pulou um dia, mas guarda a maior sequência", () => {
    const s = computeStreak(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-24"], "2026-11-26");
    expect(s.current).toBe(0);
    expect(s.longest).toBe(3);
  });

  it("datas duplicadas não inflam a contagem", () => {
    expect(computeStreak(["2026-11-26", "2026-11-26"], "2026-11-26").total).toBe(1);
  });

  it("lastDays monta a semana terminando hoje", () => {
    const week = lastDays(["2026-11-26"], 7, "2026-11-26");
    expect(week).toHaveLength(7);
    expect(week[0].date).toBe("2026-11-20");
    expect(week.at(-1)).toEqual({ date: "2026-11-26", done: true });
  });

  it("formata datas só com a primeira letra maiúscula", () => {
    expect(formatDay("2026-11-28")).toMatch(/^Sáb\., 28 de nov/);
    expect(formatLongDay("2026-11-28")).toBe("Sábado, 28 de novembro");
  });

  it("diz há quanto tempo foi o último devocional", () => {
    expect(sinceLabel("2026-11-28", "2026-11-28")).toBe("hoje");
    expect(sinceLabel("2026-11-27", "2026-11-28")).toBe("ontem");
    expect(sinceLabel("2026-11-25", "2026-11-28")).toBe("há 3 dias");
    expect(sinceLabel(null, "2026-11-28")).toBe("nunca registrou");
  });

  it("versículo do dia é estável para a mesma data", () => {
    expect(verseOfDay("2026-11-26")).toEqual(verseOfDay("2026-11-26"));
    expect(verseOfDay("2026-01-01")).toBeDefined();
  });
});
