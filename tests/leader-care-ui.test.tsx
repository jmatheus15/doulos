/** Telas do acompanhamento (ADR 0041 a 0047): motivos com o porquê, caixa, lista do grupo, tendência, jornada e abas. */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { NavLink } from "@/lib/nav";
import type { CareAlert, DiscipleSummary, GroupTrend, InboxItem } from "@/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }), usePathname: () => "/lider" }));

const { Birthdays } = await import("@/components/organisms/birthdays");
const { CareList } = await import("@/components/organisms/care-list");
const { DiscipleList } = await import("@/components/organisms/disciple-list");
const { FollowUps } = await import("@/components/organisms/follow-ups");
const { Inbox } = await import("@/components/organisms/inbox");
const { TalkRequest } = await import("@/components/organisms/talk-request");
const { JourneyTimeline } = await import("@/components/organisms/timeline");
const { TrendChart } = await import("@/components/organisms/trend-chart");
const { reasonText, whatsappLink } = await import("@/lib/care");
const { addDays, dayKey } = await import("@/lib/dates");
const { activeLink } = await import("@/lib/nav");

const today = dayKey();
const render = (ui: React.ReactNode) => renderToStaticMarkup(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

describe("motivos de cuidado na tela", () => {
  it("cada motivo explica o porquê", () => {
    expect(reasonText({ kind: "missing", days: 5, streak: 21 }).text).toBe("Estava firme há 21 dias seguidos e parou há 5 dias");
    expect(reasonText({ kind: "missing", days: 4, streak: 2 }).text).toBe("Está há 4 dias sem devocional");
    expect(reasonText({ kind: "new", days: 10 }).badge).toBe("Ainda não começou");
    expect(reasonText({ kind: "absent", meetings: 2 }).text).toBe("Faltou aos 2 últimos encontros");
    expect(reasonText({ kind: "talk", note: "Briguei com meus pais", since: new Date().toISOString() }).text).toBe("Pediu para conversar: “Briguei com meus pais”");
  });

  it("mensagem do WhatsApp muda com o motivo, sem telefone, com o primeiro nome", () => {
    for (const kind of ["talk", "missing", "new", "absent", "prayer", "birthday", "answered"] as const) {
      const url = new URL(whatsappLink("Carla Souza & Cia", kind));
      expect(url.origin + url.pathname).toBe("https://wa.me/");
      expect(url.searchParams.get("text")).toContain("Carla");
    }
    expect(new URL(whatsappLink("Ana", "birthday")).searchParams.get("text")).toMatch(/^Feliz aniversário, Ana!/);
    expect(new URL(whatsappLink("Ana")).searchParams.get("text")).toBe("Oi, Ana! Senti sua falta no devocional esses dias. Como você está? Posso orar por algo?");
  });

  it("lista: quem pediu conversa tem 'Já conversamos'; nome malicioso vira texto", () => {
    const alerts: CareAlert[] = [
      { id: "a", name: "Ana Clara", reasons: [{ kind: "talk", note: "", since: new Date().toISOString() }, { kind: "missing", days: 3, streak: 1 }] },
      { id: "b", name: "<img src=x onerror=alert(1)>", reasons: [{ kind: "absent", meetings: 2 }] },
    ];
    const html = render(<CareList alerts={alerts} />);
    expect(html.match(/Já conversamos/g)).toHaveLength(1);
    expect(html).toContain("Está há 3 dias sem devocional");
    expect(html).toContain(encodeURIComponent("Vi que você quer conversar"));
    expect(html).not.toContain("<img src=x");
    expect(html).toContain('href="/lider/discipulos/a"');
    expect(render(<CareList alerts={[]} />)).toContain("Ninguém precisa de atenção agora");
  });
});

describe("caixa Para responder na tela", () => {
  const items: InboxItem[] = [
    { kind: "devotional", id: "d1", discipleId: "a", discipleName: "Ana Clara", at: new Date().toISOString(), date: today, passage: "João 15", reflection: "Permanecer nele.", highlight: false },
    { kind: "prayer", id: "p1", discipleId: "b", discipleName: "Bruno Lima", at: new Date().toISOString(), text: "Pela entrevista", visibility: "leader", answered: false, update: "Passei para a segunda fase", prayingByMe: false },
    { kind: "lesson", id: "l1", discipleId: "a", discipleName: "Ana Clara", at: new Date().toISOString(), slug: "quem-e-jesus", title: "Quem é Jesus", answer: "O Filho de Deus." },
  ];

  it("mostra os três tipos com Visto em cada um e o 'tudo visto'", () => {
    const html = render(<Inbox items={items} />);
    expect(html).toContain("Permanecer nele.");
    expect(html).toContain("Passei para a segunda fase");
    expect(html).toContain("Concluiu “Quem é Jesus”");
    expect(html.match(/ Visto<\/button>/g)).toHaveLength(3);
    expect(html).toContain('aria-label="Marcar reflexão de Ana Clara como visto"');
    expect(html).toContain("Estou orando");
    expect(html).toContain("Destacar");
    expect(html).toContain("Marcar tudo como visto");
  });

  it("caixa vazia mostra 'Tudo em dia'; um item só não mostra 'tudo visto'", () => {
    expect(render(<Inbox items={[]} />)).toContain("Tudo em dia");
    expect(render(<Inbox items={items.slice(0, 1)} />)).not.toContain("Marcar tudo como visto");
  });
});

describe("lista do grupo, tendência, jornada e agenda", () => {
  const disciple = (over: Partial<DiscipleSummary>): DiscipleSummary => ({ id: "a", name: "Ana Clara", doneToday: true, streak: 3, lastDate: today, week: [true, false, true, true, false, true, true], ...over });

  it("cartão do discípulo: iniciais, 7 dias em bolinhas, selo do motivo e o atual marcado", () => {
    const html = render(<DiscipleList disciples={[disciple({}), disciple({ id: "b", name: "Bruno", doneToday: false, week: Array(7).fill(false) })]} badges={{ b: "Faltou aos encontros" }} current="a" />);
    expect(html).toContain(">AC<");
    expect(html).toContain('aria-label="5 de 7 dias com devocional na última semana"');
    expect(html).toContain("Faltou aos encontros");
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  });

  it("tendência: legenda, porcentagens e a tabela com as 12 semanas", () => {
    const trend: GroupTrend = { weeks: Array.from({ length: 12 }, (_, i) => ({ start: addDays(today, (i - 12) * 7 + 1), end: addDays(today, (i - 11) * 7), constancy: i / 11, attendance: i % 2 ? 0.5 : null })) };
    const html = render(<TrendChart trend={trend} />);
    expect(html).toContain("Constância no devocional");
    expect(html).toContain("Presença nos encontros");
    expect(html.match(/<th scope="row"/g)).toHaveLength(12);
    expect(html).toContain("sem encontro");
    expect(html).toContain("Constância nesta semana: 100%");
  });

  it("linha do tempo, aniversários, próximos passos e 'Quero conversar'", () => {
    expect(render(<JourneyTimeline items={[{ date: today, kind: "journey", text: "Batismo" }]} />)).toContain("Batismo");
    expect(render(<JourneyTimeline items={[]} />)).toContain("Nenhum marco ainda");
    const b = render(<Birthdays items={[{ id: "a", name: "Ana Clara", date: today, inDays: 0 }]} />);
    expect(b).toContain("Hoje!");
    expect(b).toContain(encodeURIComponent("Feliz aniversário, Ana!").slice(0, 20));
    const f = render(<FollowUps items={[{ noteId: "n", discipleId: "a", name: "Ana Clara", text: "Ligar", followUpOn: addDays(today, -2) }]} />);
    expect(f).toContain("Atrasado 2 dias");
    expect(render(<TalkRequest request={null} leaderName="Pr. Marcos" />)).toContain("Quero conversar com Pr.");
    const pending = render(<TalkRequest request={{ at: new Date().toISOString(), note: "Depois do culto" }} leaderName="Marcos Silva" />);
    expect(pending).toContain("Marcos já sabe que você quer conversar");
    expect(pending).toContain("Depois do culto");
  });
});

describe("abas do líder", () => {
  const leader: NavLink[] = [
    { href: "/lider", label: "Hoje", icon: "today" },
    { href: "/lider/grupo", label: "Grupo", icon: "group", also: ["/lider/discipulos", "/lider/relatorio"] },
    { href: "/lider/oracao", label: "Oração", icon: "prayer" },
  ];
  it.each([
    ["/lider", "Hoje"],
    ["/lider/encontro", "Hoje"],
    ["/lider/grupo", "Grupo"],
    ["/lider/discipulos/abc", "Grupo"],
    ["/lider/relatorio", "Grupo"],
    ["/lider/oracao", "Oração"],
  ])("%s marca %s", (path, label) => expect(activeLink(leader, path)?.label).toBe(label));
});
