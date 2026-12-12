/** Cuidado entre o grupo na tela (ADR 0026). */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MeetingCard, meetingWhen } from "@/components/molecules/meeting-card";
import { PrayerItem } from "@/components/molecules/prayer-item";
import { addDays, dayKey } from "@/lib/dates";
import type { PrayerDTO } from "@/types";

const prayer = (praying: string[]): PrayerDTO => ({
  id: "1",
  text: "Pela saúde da minha avó",
  answered: false,
  createdAt: new Date().toISOString(),
  visibility: "group",
  praying,
  prayingByMe: false,
  updates: [],
});

describe("quem está orando", () => {
  it("o autor vê os nomes", () => {
    const html = renderToStaticMarkup(<PrayerItem prayer={prayer(["Bruno", "Pr. Marcos"])} isAuthor />);
    expect(html).toContain("Bruno e Pr. Marcos estão orando por você");
    expect(renderToStaticMarkup(<PrayerItem prayer={prayer(["Bruno"])} isAuthor />)).toContain("Bruno está orando por você");
  });

  it("quem vê no mural vê só quantos", () => {
    const html = renderToStaticMarkup(<PrayerItem prayer={prayer(["Bruno", "Carla", "Pr. Marcos"])} author="Ana" />);
    expect(html).toContain("3 pessoas orando");
    expect(html).not.toContain("Bruno");
  });

  it("ninguém orando: nada aparece", () => {
    expect(renderToStaticMarkup(<PrayerItem prayer={prayer([])} isAuthor />)).not.toContain("orando");
  });
});

describe("atualizações no pedido (ADR 0031)", () => {
  it("aparecem em ordem, como texto, com a data", () => {
    const html = renderToStaticMarkup(
      <PrayerItem
        prayer={{ ...prayer([]), updates: [{ text: "Saiu da UTI!", createdAt: "2026-12-10T15:00:00.000Z" }, { text: "<b>Teve alta</b>", createdAt: "2026-12-12T15:00:00.000Z" }] }}
      />,
    );
    expect(html).toContain('aria-label="Atualizações do pedido"');
    expect(html.indexOf("Saiu da UTI!")).toBeLessThan(html.indexOf("Teve alta"));
    expect(html).toContain("&lt;b&gt;Teve alta");
    expect(html).toContain("10/12/2026");
  });
});

describe("próximo encontro", () => {
  const today = dayKey();

  it("hoje, amanhã ou a data por extenso", () => {
    expect(meetingWhen({ date: today, time: "19:30" }, today)).toBe("Hoje, às 19:30");
    expect(meetingWhen({ date: addDays(today, 1), time: "08:00" }, today)).toBe("Amanhã, às 08:00");
    expect(meetingWhen({ date: "2026-12-12", time: "19:30" }, "2026-12-08")).toBe("Sábado, 12 de dezembro, às 19:30");
  });

  it("o local abre no mapa, com o texto codificado e sem virar HTML (XSS)", () => {
    const html = renderToStaticMarkup(<MeetingCard meeting={{ date: today, time: "19:30", place: `Rua A, 10 & <script>x</script>` }} />);
    expect(html).toContain("https://www.google.com/maps/search/?api=1&amp;query=Rua%20A%2C%2010%20%26%20%3Cscript%3Ex%3C%2Fscript%3E");
    expect(html).not.toContain("<script>");
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
