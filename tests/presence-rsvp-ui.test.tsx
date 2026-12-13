/** Telas de visitantes na presença (ADR 0051), "Vou" (ADR 0052), hora do lembrete (ADR 0053) e jornada do discípulo (ADR 0054). */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { AttendanceMeeting } from "@/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }), usePathname: () => "/lider" }));

const { JourneySteps } = await import("@/components/molecules/journey-steps");
const { MeetingCard } = await import("@/components/molecules/meeting-card");
const { RsvpSummaryLine } = await import("@/components/molecules/rsvp-summary");
const { AttendanceForm } = await import("@/components/organisms/attendance-form");
const { ReminderHourPicker } = await import("@/components/organisms/reminder-hour-picker");
const { RsvpButtons } = await import("@/components/organisms/rsvp-buttons");
const { addDays, dayKey } = await import("@/lib/dates");

const today = dayKey();
const render = (ui: React.ReactNode) => renderToStaticMarkup(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

describe("presença com visitantes", () => {
  const meeting: AttendanceMeeting = {
    date: today,
    time: "19:30",
    place: "Casa",
    present: ["d1"],
    summary: "",
    visitors: [
      { id: "v1", name: "Igor", present: true },
      { id: "v2", name: '<b onclick="x">Bia</b>', present: false },
    ],
  };

  it("lista os visitantes com a marcação certa e conta quem veio", () => {
    const html = render(<AttendanceForm meeting={meeting} disciples={[{ id: "d1", name: "Ana" }]} />);
    expect(html).toContain("1 de 1 presentes, mais 1 visitante.");
    expect(html).toContain("<legend");
    expect(html).toContain("Igor");
    expect(html).not.toContain("<b onclick"); // nome do visitante sai como texto
    expect(html).toContain('placeholder="Visitante novo: nome"');
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>.*Adicionar<\/button>/); // sem nome, não adiciona
  });

  it("sem visitantes ainda, mostra só o campo para adicionar", () => {
    const html = render(<AttendanceForm meeting={{ ...meeting, visitors: [] }} disciples={[]} />);
    expect(html).toContain("Visitante novo: nome");
    expect(html).not.toContain("mais 0");
  });
});

describe("Vou ou Não vou", () => {
  it("os botões dizem qual foi a resposta", () => {
    const yes = render(<RsvpButtons date={addDays(today, 2)} going />);
    expect(yes).toMatch(/aria-pressed="true"[^>]*>.*Vou</);
    expect(yes).toContain("Seu líder já sabe que você vai.");
    const none = render(<RsvpButtons date={addDays(today, 2)} going={null} />);
    expect(none).not.toContain('aria-pressed="true"');
    expect(none).not.toContain("Seu líder já sabe");
    expect(render(<RsvpButtons date={addDays(today, 2)} going={false} />)).toContain("não vai");
  });

  it("o cartão do encontro leva as ações por baixo", () => {
    const html = render(
      <MeetingCard meeting={{ date: addDays(today, 2), time: "19:30", place: "Igreja", title: "Célula" }}>
        <RsvpButtons date={addDays(today, 2)} going={null} />
      </MeetingCard>,
    );
    expect(html).toContain("Próximo encontro: Célula");
    expect(html).toContain('aria-label="Você vai ao encontro?"');
  });

  it("o líder vê os números e os nomes", () => {
    const html = render(<RsvpSummaryLine rsvp={{ date: today, going: ["Ana"], notGoing: ["Bruno", "Carla"], pending: [] }} />);
    expect(html).toContain("1 vai, 2 não vão");
    expect(html).toContain("Bruno, Carla");
    expect(html).not.toContain("Sem resposta");
    expect(render(<RsvpSummaryLine rsvp={{ date: today, going: [], notGoing: [], pending: ["Ana"] }} />)).toContain("Ninguém confirmou ainda, 1 sem resposta");
  });
});

describe("hora do lembrete e jornada", () => {
  it("oferece das 6h às 22h, com a hora atual escolhida", () => {
    const html = render(<ReminderHourPicker hour={7} />);
    expect(html).toContain('<option value="6">6h</option>');
    expect(html).toContain('<option value="22">22h</option>');
    expect(html).not.toContain('value="23"');
    expect(html).toMatch(/<option value="7" selected="">7h<\/option>/);
  });

  it("mostra as quatro etapas, com a data das marcadas", () => {
    const html = render(<JourneySteps journey={[{ step: "baptism", date: "2026-03-08" }]} />);
    expect(html).toContain("Batismo");
    expect(html).toContain("8 de março de 2026");
    expect(html.match(/Ainda pela frente/g)).toHaveLength(3);
  });
});
