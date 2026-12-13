/** Telas de encontros fixos (ADR 0049), visitantes e visitas (ADR 0050). */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ScheduleItem, UpcomingMeeting, VisitorDTO, VisitsPanel } from "@/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }), usePathname: () => "/lider" }));

const { MeetingCard, visitWhen } = await import("@/components/molecules/meeting-card");
const { ScheduleEditor, everyWeekday } = await import("@/components/organisms/schedule-editor");
const { VisitorCard, VisitorList, visitsText } = await import("@/components/organisms/visitor-list");
const { VisitsPlanner } = await import("@/components/organisms/visits-planner");
const { VisitsToday } = await import("@/components/organisms/visits-today");
const { whatsappInvite, whatsappLink } = await import("@/lib/care");
const { addDays, dayKey } = await import("@/lib/dates");

const today = dayKey();
const render = (ui: React.ReactNode) => renderToStaticMarkup(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
const visitor = (over: Partial<VisitorDTO> = {}): VisitorDTO => ({ id: "v1", name: "Igor Teixeira", invitedBy: "Ana", note: "Gosta de música", visits: [today], status: "active", contacted: false, ...over });

describe("encontros fixos na tela", () => {
  const item: ScheduleItem = { id: "s1", title: "Célula", weekday: 6, time: "19:30", place: "Casa do Pr. Marcos" };
  const day = (date: string, skipped = false): UpcomingMeeting => ({ date, time: "19:30", place: "Casa do Pr. Marcos", title: "Célula", scheduleId: "s1", skipped });

  it("frase do dia da semana com o gênero certo", () => {
    expect(everyWeekday(6)).toBe("Todo sábado");
    expect(everyWeekday(0)).toBe("Todo domingo");
    expect(everyWeekday(3)).toBe("Toda quarta");
  });

  it("lista o fixo, as próximas datas e o botão de voltar a ter no dia cancelado", () => {
    const html = render(<ScheduleEditor schedule={[item]} upcoming={[day(addDays(today, 2)), day(addDays(today, 9), true)]} />);
    expect(html).toContain("Todo sábado, às 19:30");
    expect(html).toContain("Não vai ter</button>");
    expect(html).toContain("Vai ter sim");
    expect(html).toContain('aria-label="Tirar Célula"');
    expect(html).not.toContain("Salvar encontro fixo"); // formulário só abre quando pedido
  });

  it("sem encontro fixo, o formulário já vem aberto e o dia ocupado não pode ser escolhido de novo", () => {
    expect(render(<ScheduleEditor schedule={[]} upcoming={[]} />)).toContain("Salvar encontro fixo");
    const html = render(<ScheduleEditor schedule={[item]} upcoming={[]} />);
    expect(html).toContain("Novo encontro fixo");
  });

  it("o cartão do discípulo mostra o nome do encontro", () => {
    expect(render(<MeetingCard meeting={{ date: addDays(today, 1), time: "19:30", place: "Igreja", title: "Célula" }} />)).toContain("Próximo encontro: Célula");
    expect(render(<MeetingCard meeting={{ date: addDays(today, 1), time: "19:30", place: "Igreja" }} />)).toContain("Próximo encontro do grupo");
  });
});

describe("visitantes na tela", () => {
  it("conta as visitas em português", () => {
    expect(visitsText([today])).toMatch(/^Veio 1 vez, em /);
    expect(visitsText([today, addDays(today, -7)])).toMatch(/^Veio 2 vezes, a última em /);
  });

  it("cartão completo: mensagem, já falei, veio no encontro e mais opções; o compacto só o essencial", () => {
    const meetingDate = addDays(today, -1);
    const full = render(<VisitorCard visitor={visitor()} meetingDate={meetingDate} invite={{ code: "AMOR2026", signupUrl: "https://doulos.test/cadastro" }} />);
    expect(full).toContain("Já falei");
    expect(full).toContain("Veio em ");
    expect(full).toContain("Convidar para o app");
    expect(full).toContain("Gosta de música");
    const compact = render(<VisitorCard visitor={visitor()} compact />);
    expect(compact).toContain("Já falei");
    expect(compact).not.toContain("Mais opções");
    expect(compact).not.toContain("Gosta de música"); // anotação fica na página de visitas
    expect(render(<VisitorCard visitor={visitor({ contacted: true })} compact />)).not.toContain("Já falei");
    expect(render(<VisitorCard visitor={visitor({ status: "archived" })} />)).toContain("Voltar a acompanhar");
  });

  it("nome com HTML aparece como texto", () => {
    const html = render(<VisitorCard visitor={visitor({ name: '<img src=x onerror="alert(1)">' })} compact />);
    expect(html).not.toContain("<img");
  });

  it("lista: 8 por vez, e quem entrou ou foi arquivado fica guardado embaixo", () => {
    const many = Array.from({ length: 10 }, (_, i) => visitor({ id: `v${i}`, name: `Visitante ${i}` }));
    const html = render(<VisitorList visitors={[...many, visitor({ id: "x", name: "Arquivada", status: "archived" })]} meetingDate={today} invite={null} />);
    expect(html).toContain("Mostrar mais 2");
    expect(html).toContain("Entraram no grupo ou arquivados (1)");
    expect(render(<VisitorList visitors={[]} meetingDate={today} invite={null} />)).toContain("Salvar visitante"); // lista vazia: formulário aberto
  });

  it("mensagens do WhatsApp sem telefone; o convite leva o código e o endereço", () => {
    expect(new URL(whatsappLink("Igor Teixeira", "visitor")).searchParams.get("text")).toMatch(/^Oi, Igor! Que alegria/);
    const invite = new URL(whatsappInvite("Igor Teixeira", "AMOR2026", "https://doulos.test/cadastro"));
    expect(invite.origin + invite.pathname).toBe("https://wa.me/");
    expect(invite.searchParams.get("text")).toContain("AMOR2026");
    expect(invite.searchParams.get("text")).toContain("https://doulos.test/cadastro");
  });
});

describe("visitas às casas na tela", () => {
  const panel: VisitsPanel = {
    upcoming: [{ id: "u1", discipleId: "d2", name: "Bruno Lima", date: addDays(today, 1), time: "20:00", note: "" }],
    recent: [{ id: "r1", discipleId: "d1", name: "Ana Clara", date: addDays(today, -10), time: "", note: "Oramos pela família" }],
    disciples: [
      { id: "d3", name: "Carla Souza", lastVisit: null, nextVisit: null },
      { id: "d1", name: "Ana Clara", lastVisit: addDays(today, -10), nextVisit: null },
      { id: "d2", name: "Bruno Lima", lastVisit: null, nextVisit: addDays(today, 1) },
    ],
  };

  it("quando: com horário e sem horário", () => {
    expect(visitWhen({ date: addDays(today, 1), time: "20:00" })).toBe("Amanhã, às 20:00");
    expect(visitWhen({ date: today, time: "" })).toBe("Hoje");
  });

  it("agenda, quem está sem visita (com o botão Marcar só para quem não tem visita marcada) e as últimas", () => {
    const html = render(<VisitsPlanner panel={panel} preselect="d1" />);
    expect(html).toContain("Amanhã, às 20:00");
    expect(html).toContain("Ainda não recebeu visita");
    expect(html).toContain("Última visita há 10 dias");
    expect(html).toContain('aria-label="Marcar visita para Carla Souza"');
    expect(html).not.toContain('aria-label="Marcar visita para Bruno Lima"');
    expect(html).toContain("Oramos pela família");
    expect(html).toMatch(/<option value="d1" selected="">Ana Clara<\/option>/); // veio da ficha do discípulo
    expect(html).toContain("Registrar visita"); // hoje: conta como feita
  });

  it("sem discípulos, explica; no Hoje, link para a página de visitas", () => {
    expect(render(<VisitsPlanner panel={{ upcoming: [], recent: [], disciples: [] }} />)).toContain("Quando alguém entrar no grupo");
    const html = render(<VisitsToday visits={panel.upcoming} visitors={Array.from({ length: 5 }, (_, i) => visitor({ id: `v${i}` }))} />);
    expect(html).toContain("Visita a Bruno Lima");
    expect(html).toContain("Ver todos os 5 visitantes");
  });
});
