/** Encontros fixos da semana (ADR 0049), visitantes do encontro e visitas às casas (ADR 0050). */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeDisciple, makeLeader } from "./helpers";

const push = vi.hoisted(() => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
vi.mock("web-push", () => push);

const { addDays, dayKey } = await import("@/lib/dates");
const meeting = await import("@/lib/services/meeting");
const { getAttendanceMeeting } = await import("@/lib/services/attendance");
const { meetingReminders, subscribePush } = await import("@/lib/services/reminders");
const visitors = await import("@/lib/services/visitors");
const visits = await import("@/lib/services/visits");
const { getLeaderToday } = await import("@/lib/services/leader-today");
const { getTimeline } = await import("@/lib/services/journey");
const { removeDisciple } = await import("@/lib/services/group");
const { deleteAccount, joinGroup } = await import("@/lib/services/users");
const { collectMyData } = await import("@/lib/services/export");
const { User } = await import("@/models/User");
const { Visit } = await import("@/models/Visit");
const { Visitor } = await import("@/models/Visitor");

const today = dayKey();
const wd = meeting.weekdayOf;
const cell = (weekday: number, extra = {}) => ({ title: "Célula", weekday, time: "19:30", place: "Casa do Pr. Marcos", ...extra });

beforeEach(() => {
  push.sendNotification.mockReset().mockResolvedValue({ statusCode: 201 });
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "chave-publica-de-teste";
  process.env.VAPID_PRIVATE_KEY = "chave-privada-de-teste";
  process.env.VAPID_SUBJECT = "https://doulos-sigma.vercel.app";
});

describe("encontros fixos da semana", () => {
  // 2026-12-13 é domingo
  const l = {
    meeting: { date: "2026-12-30", time: "20:00", place: "Igreja" },
    schedule: [
      { _id: "a", title: "Célula", weekday: 6, time: "19:30", place: "Casa", skipped: ["2026-12-19"] },
      { _id: "b", title: "", weekday: 3, time: "20:00", place: "Igreja", skipped: [] },
    ],
  };

  it("lista os dias na ordem, marca os cancelados e inclui o avulso", () => {
    const days = meeting.meetingDays(l, "2026-12-13", "2026-12-31");
    expect(days.map((d) => [d.date, d.scheduleId, d.skipped])).toEqual([
      ["2026-12-16", "b", false],
      ["2026-12-19", "a", true],
      ["2026-12-23", "b", false],
      ["2026-12-26", "a", false],
      ["2026-12-30", "b", false],
      ["2026-12-30", null, false],
    ]);
    expect(days[1]).toMatchObject({ title: "Célula", time: "19:30", place: "Casa" });
    expect(days[0]).not.toHaveProperty("title"); // sem nome: nada de título vazio
  });

  it("próximo encontro pula o dia cancelado; o último que já chegou serve para a presença", () => {
    const onlySaturday = { schedule: [l.schedule[0]] };
    expect(meeting.nextMeeting(onlySaturday, "2026-12-13")).toEqual({ date: "2026-12-26", time: "19:30", place: "Casa", title: "Célula" });
    expect(meeting.nextMeeting(onlySaturday, "2026-12-26")?.date).toBe("2026-12-26"); // hoje conta
    expect(meeting.lastMeeting(onlySaturday, "2026-12-24")?.date).toBe("2026-12-12"); // 19 foi cancelado
    expect(meeting.lastMeeting(onlySaturday, "2026-12-26")?.date).toBe("2026-12-26");
    // avulso antigo continua valendo para a presença quando não há fixo (ADR 0029)
    expect(meeting.lastMeeting({ meeting: { date: "2026-10-01", time: "19:00", place: "Casa" } }, "2026-12-13")?.date).toBe("2026-10-01");
    // avulso marcado para longe ainda é encontrado
    expect(meeting.nextMeeting({ meeting: { date: "2027-06-01", time: "19:00", place: "Igreja" } }, "2026-12-13")?.date).toBe("2027-06-01");
    expect(meeting.nextMeeting(null, "2026-12-13")).toBeNull();
  });

  it("o líder cria, edita, cancela uma semana e tira; o grupo vê o próximo com o nome", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const target = wd(addDays(today, 2));
    const item = await meeting.addScheduleItem(leader.id, cell(target));
    expect(item).toMatchObject({ title: "Célula", weekday: target });

    const next = await meeting.getGroupMeeting(ana.id);
    expect(next).toEqual({ date: addDays(today, 2), time: "19:30", place: "Casa do Pr. Marcos", title: "Célula" });

    await meeting.setScheduleSkip(leader.id, item.id, { date: addDays(today, 2), skipped: true });
    expect((await meeting.getGroupMeeting(ana.id))?.date).toBe(addDays(today, 9));
    const s = await meeting.getMeetingSchedule(leader.id);
    expect(s.upcoming.filter((u) => u.skipped).map((u) => u.date)).toEqual([addDays(today, 2)]);
    await meeting.setScheduleSkip(leader.id, item.id, { date: addDays(today, 2), skipped: false });
    expect((await meeting.getGroupMeeting(ana.id))?.date).toBe(addDays(today, 2));

    // mudar o dia da semana apaga os cancelamentos antigos
    await meeting.setScheduleSkip(leader.id, item.id, { date: addDays(today, 2), skipped: true });
    await meeting.updateScheduleItem(leader.id, item.id, cell(wd(addDays(today, 3)), { title: "Oração" }));
    expect((await meeting.getMeetingSchedule(leader.id)).schedule).toEqual([{ id: item.id, title: "Oração", weekday: wd(addDays(today, 3)), time: "19:30", place: "Casa do Pr. Marcos" }]);
    expect((await meeting.getMeetingSchedule(leader.id)).upcoming.every((u) => !u.skipped)).toBe(true);

    await meeting.removeScheduleItem(leader.id, item.id);
    expect(await meeting.getGroupMeeting(ana.id)).toBeNull();
  });

  it("um encontro fixo por dia da semana, no máximo 7; data errada para cancelar é recusada", async () => {
    const leader = await makeLeader();
    const item = await meeting.addScheduleItem(leader.id, cell(1));
    await expect(meeting.addScheduleItem(leader.id, cell(1, { time: "08:00" }))).rejects.toMatchObject({ status: 409 });
    const other = await meeting.addScheduleItem(leader.id, cell(2));
    await expect(meeting.updateScheduleItem(leader.id, other.id, cell(1))).rejects.toMatchObject({ status: 409 });
    for (const d of [0, 3, 4, 5, 6]) await meeting.addScheduleItem(leader.id, cell(d));
    await expect(meeting.addScheduleItem(leader.id, cell(0, { time: "07:00" }))).rejects.toMatchObject({ status: 409 });

    const mondayAhead = [1, 2, 3, 4, 5, 6, 7].map((n) => addDays(today, n)).find((d) => wd(d) === 1)!;
    await expect(meeting.setScheduleSkip(leader.id, item.id, { date: addDays(mondayAhead, 1), skipped: true })).rejects.toMatchObject({ status: 422 });
    await expect(meeting.setScheduleSkip(leader.id, item.id, { date: addDays(today, -7), skipped: true })).rejects.toMatchObject({ status: 422 });
    await expect(meeting.addScheduleItem(leader.id, { ...cell(1), weekday: 7 })).rejects.toMatchObject({ status: 422 });
    await expect(meeting.addScheduleItem(leader.id, { ...cell(1), weekday: "1" })).rejects.toMatchObject({ status: 422 });
  });

  it("presença: o encontro fixo mais recente que já chegou aparece para marcar", async () => {
    const leader = await makeLeader();
    await meeting.addScheduleItem(leader.id, cell(wd(addDays(today, -2))));
    expect(await getAttendanceMeeting(leader.id)).toMatchObject({ date: addDays(today, -2), title: "Célula", present: [] });
  });

  it("véspera: encontro fixo de amanhã avisa o grupo com o nome; cancelado não avisa", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    await subscribePush(ana.id, { endpoint: "https://fcm.googleapis.com/fcm/send/ana", keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" } });
    const item = await meeting.addScheduleItem(leader.id, cell(wd(addDays(today, 1))));
    expect(await meetingReminders()).toEqual({ meetings: 1 });
    expect(JSON.parse(push.sendNotification.mock.calls[0][1])).toEqual({ title: "Encontro amanhã", body: "Célula, às 19:30, em Casa do Pr. Marcos.", url: "/" });

    push.sendNotification.mockClear();
    await meeting.setScheduleSkip(leader.id, item.id, { date: addDays(today, 1), skipped: true });
    expect(await meetingReminders()).toEqual({ meetings: 0 });
    expect(push.sendNotification).not.toHaveBeenCalled();
  });
});

describe("visitantes do encontro", () => {
  it("registra, marca visitas e lembra o líder até ele falar; voltou depois, lembra de novo", async () => {
    const leader = await makeLeader();
    const v = await visitors.addVisitor(leader.id, { name: "Carla Souza", invitedBy: "Ana", date: addDays(today, -3) });
    expect(v).toMatchObject({ name: "Carla Souza", invitedBy: "Ana", visits: [addDays(today, -3)], status: "active", contacted: false });
    expect((await getLeaderToday(leader.id)).visitors.map((x) => x.id)).toEqual([v.id]);

    expect((await visitors.updateVisitor(leader.id, v.id, { contacted: true })).contacted).toBe(true);
    expect((await getLeaderToday(leader.id)).visitors).toEqual([]);

    const again = await visitors.setVisitorVisit(leader.id, v.id, { date: today, came: true });
    expect(again.visits).toEqual([today, addDays(today, -3)]);
    expect(again.contacted).toBe(false); // falou antes desta visita
    expect((await visitors.setVisitorVisit(leader.id, v.id, { date: today, came: false })).visits).toEqual([addDays(today, -3)]);
  });

  it("arquivado volta a ser acompanhado se vier de novo; a lista põe quem está sendo acompanhado primeiro", async () => {
    const leader = await makeLeader();
    const a = await visitors.addVisitor(leader.id, { name: "Bia", date: addDays(today, -20) });
    const b = await visitors.addVisitor(leader.id, { name: "Caio", date: addDays(today, -1) });
    await visitors.updateVisitor(leader.id, a.id, { status: "archived" });
    expect((await visitors.listVisitors(leader.id)).map((x) => [x.name, x.status])).toEqual([["Caio", "active"], ["Bia", "archived"]]);
    expect((await getLeaderToday(leader.id)).visitors.map((x) => x.id)).toEqual([b.id]); // a Bia veio há 20 dias e está arquivada
    expect((await visitors.setVisitorVisit(leader.id, a.id, { date: today, came: true })).status).toBe("active");
    await visitors.deleteVisitor(leader.id, b.id);
    expect((await visitors.listVisitors(leader.id)).map((x) => x.name)).toEqual(["Bia"]);
  });

  it("entrada inválida e visitante de outro líder", async () => {
    const leader = await makeLeader();
    const other = await makeLeader();
    const v = await visitors.addVisitor(leader.id, { name: "Carla", date: today });
    await expect(visitors.addVisitor(leader.id, { name: "C", date: today })).rejects.toMatchObject({ status: 422 });
    await expect(visitors.addVisitor(leader.id, { name: "Carla", date: addDays(today, 1) })).rejects.toMatchObject({ status: 422 });
    await expect(visitors.addVisitor(leader.id, { name: { $ne: null }, date: today })).rejects.toMatchObject({ status: 422 });
    await expect(visitors.updateVisitor(leader.id, v.id, {})).rejects.toMatchObject({ status: 422 });
    await expect(visitors.updateVisitor(leader.id, v.id, { status: "deleted" })).rejects.toMatchObject({ status: 422 });
    await expect(visitors.updateVisitor(other.id, v.id, { contacted: true })).rejects.toMatchObject({ status: 404 });
    await expect(visitors.setVisitorVisit(other.id, v.id, { date: today, came: true })).rejects.toMatchObject({ status: 404 });
    await expect(visitors.deleteVisitor(other.id, v.id)).rejects.toMatchObject({ status: 404 });
    expect(await visitors.listVisitors(other.id)).toEqual([]);
  });
});

describe("visitas às casas", () => {
  it("agenda e registra; o painel põe quem nunca foi visitado primeiro e mostra a agenda", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode, "Ana Clara");
    const bruno = await makeDisciple(leader.inviteCode, "Bruno Lima");
    const carla = await makeDisciple(leader.inviteCode, "Carla Souza");
    await visits.addVisit(leader.id, { disciple: ana.id, date: addDays(today, -30), note: "Conversamos sobre o trabalho" });
    await visits.addVisit(leader.id, { disciple: bruno.id, date: addDays(today, -5) });
    const next = await visits.addVisit(leader.id, { disciple: ana.id, date: addDays(today, 2), time: "19:00" });
    expect(next).toMatchObject({ name: "Ana Clara", date: addDays(today, 2), time: "19:00", note: "" });

    const p = await visits.getVisitsPanel(leader.id);
    expect(p.disciples.map((d) => [d.name, d.lastVisit, d.nextVisit])).toEqual([
      ["Carla Souza", null, null],
      ["Bruno Lima", addDays(today, -5), null],
      ["Ana Clara", addDays(today, -30), addDays(today, 2)], // já tem visita marcada: vai para o fim
    ]);
    expect(p.upcoming.map((v) => v.id)).toEqual([next.id]);
    expect(p.recent.map((v) => v.name)).toEqual(["Bruno Lima", "Ana Clara"]);
    expect((await getLeaderToday(leader.id)).visits.map((v) => v.id)).toEqual([next.id]);

    expect((await visits.updateVisit(leader.id, next.id, { time: "", note: "Levar a Bíblia" })).note).toBe("Levar a Bíblia");
    // a visita feita entra na linha do tempo; a agendada ainda não
    expect((await getTimeline(leader.id, ana.id)).filter((t) => t.kind === "visit").map((t) => t.date)).toEqual([addDays(today, -30)]);
    expect(carla).toBeTruthy();
  });

  it("só para discípulos do próprio grupo; outro líder não vê nem mexe", async () => {
    const leader = await makeLeader();
    const other = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const v = await visits.addVisit(leader.id, { disciple: ana.id, date: today });
    await expect(visits.addVisit(other.id, { disciple: ana.id, date: today })).rejects.toMatchObject({ status: 404 });
    await expect(visits.updateVisit(other.id, v.id, { note: "x" })).rejects.toMatchObject({ status: 404 });
    await expect(visits.deleteVisit(other.id, v.id)).rejects.toMatchObject({ status: 404 });
    await expect(visits.addVisit(leader.id, { disciple: { $ne: null }, date: today })).rejects.toMatchObject({ status: 422 });
    await expect(visits.addVisit(leader.id, { disciple: ana.id, date: addDays(today, 400) })).rejects.toMatchObject({ status: 422 });
    await expect(visits.addVisit(leader.id, { disciple: ana.id, date: today, time: "25:00" })).rejects.toMatchObject({ status: 422 });
    expect((await visits.getVisitsPanel(other.id)).upcoming).toEqual([]);
    await visits.deleteVisit(leader.id, v.id);
    expect(await Visit.countDocuments()).toBe(0);
  });

  it("sair do grupo, trocar de grupo ou apagar a conta leva as visitas e os visitantes junto", async () => {
    const leader = await makeLeader();
    const other = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const bruno = await makeDisciple(leader.inviteCode);
    await visits.addVisit(leader.id, { disciple: ana.id, date: today });
    await visits.addVisit(leader.id, { disciple: bruno.id, date: addDays(today, 1) });
    await removeDisciple(leader.id, ana.id);
    expect(await Visit.countDocuments({ disciple: ana.id })).toBe(0);

    await joinGroup(bruno.id, { inviteCode: other.inviteCode });
    expect(await Visit.countDocuments({ disciple: bruno.id })).toBe(0);

    await visitors.addVisitor(leader.id, { name: "Carla", date: today });
    await visits.addVisit(leader.id, { disciple: (await makeDisciple(leader.inviteCode)).id, date: today });
    const data = await collectMyData(leader.id);
    expect(data.visitors).toEqual([{ name: "Carla", invitedBy: "", note: "", visits: [today], status: "active" }]);
    expect(data.visits).toHaveLength(1);
    await deleteAccount(leader.id, { password: "senha1234" });
    expect(await Visitor.countDocuments()).toBe(0);
    expect(await Visit.countDocuments()).toBe(0);
    expect(await User.countDocuments({ _id: leader.id })).toBe(0);
  });
});
