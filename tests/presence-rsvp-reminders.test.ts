/** Visitantes na presença (ADR 0051), "Vou" no encontro (ADR 0052), hora do lembrete (ADR 0053) e jornada do discípulo (ADR 0054). */
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/types";
import { makeDisciple, makeLeader } from "./helpers";

const push = vi.hoisted(() => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
vi.mock("web-push", () => push);
const session = vi.hoisted(() => ({ user: null as SessionUser | null }));
vi.mock("next-auth", async (orig) => ({
  ...(await orig<typeof import("next-auth")>()),
  getServerSession: async () => (session.user ? { user: session.user } : null),
}));

const rsvpRoute = await import("@/app/api/meeting/rsvp/route");
const attendanceRoute = await import("@/app/api/leader/attendance/route");
const meRoute = await import("@/app/api/me/route");
const { addDays, dayKey } = await import("@/lib/dates");
const { REMINDER_HOURS } = await import("@/lib/reminder-hours");
const { getAttendanceMeeting, setAttendance } = await import("@/lib/services/attendance");
const { addScheduleItem, getMeetingAgenda, setScheduleSkip, weekdayOf } = await import("@/lib/services/meeting");
const { getMyRsvp, getRsvpSummary, setRsvp } = await import("@/lib/services/rsvp");
const { sendDailyReminders, subscribePush, REMINDER } = await import("@/lib/services/reminders");
const { addVisitor, listVisitors } = await import("@/lib/services/visitors");
const { setJourneyStep } = await import("@/lib/services/journey");
const { removeDisciple } = await import("@/lib/services/group");
const { deleteAccount, getAccount, updateProfile } = await import("@/lib/services/users");
const { saveTodayDevotional } = await import("@/lib/services/devotionals");
const { Rsvp } = await import("@/models/Rsvp");
const { User } = await import("@/models/User");

const today = dayKey();
/** Hoje, na hora `h` e meia de Brasília (UTC-3). */
const at = (h: number) => new Date(Date.parse(`${today}T00:00:00Z`) + (h + 3) * 3600e3 + 30 * 60e3);
const device = (n: number) => ({
  endpoint: `https://fcm.googleapis.com/fcm/send/aparelho-${n}`,
  keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" },
});
const sent = (title: string) => push.sendNotification.mock.calls.filter(([, p]) => JSON.parse(p).title === title).map(([s]) => s.endpoint.split("-").at(-1));

type H = (req: Request, ctx: { params: Promise<never> }) => Promise<Response>;
async function call(h: unknown, method: string, body?: unknown) {
  const init: RequestInit = { method, ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) };
  const res = await (h as H)(new Request("http://localhost/api/x", init), { params: Promise.resolve({} as never) });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}
const as = (u: { id: string; email: string }, role: SessionUser["role"]) => (session.user = { id: u.id, email: u.email, name: "x", role });

beforeEach(() => {
  session.user = null;
  push.sendNotification.mockReset().mockResolvedValue({ statusCode: 201 });
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "chave-publica-de-teste";
  process.env.VAPID_PRIVATE_KEY = "chave-privada-de-teste";
  process.env.VAPID_SUBJECT = "https://doulos-sigma.vercel.app";
});

describe("visitantes na lista de presença", () => {
  it("aparecem junto com o grupo e são marcados no mesmo envio", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    await addScheduleItem(leader.id, { weekday: weekdayOf(addDays(today, -1)), time: "19:30", place: "Casa" });
    const date = addDays(today, -1);
    const igor = await addVisitor(leader.id, { name: "Igor", date: addDays(today, -8) });
    const bia = await addVisitor(leader.id, { name: "Bia", date });
    expect((await getAttendanceMeeting(leader.id))!.visitors).toEqual([
      { id: bia.id, name: "Bia", present: true },
      { id: igor.id, name: "Igor", present: false },
    ]);

    await setAttendance(leader.id, { date, present: [ana.id], visitors: [igor.id] });
    const list = await listVisitors(leader.id);
    expect(list.find((v) => v.id === igor.id)!.visits).toEqual([date, addDays(today, -8)]);
    expect(list.find((v) => v.id === bia.id)!.visits).toEqual([]); // desmarcada
    // sem `visitors`, a presença não mexe nos visitantes
    await setAttendance(leader.id, { date, present: [] });
    expect((await listVisitors(leader.id)).find((v) => v.id === igor.id)!.visits[0]).toBe(date);
  });

  it("visitante de outro líder é recusado e nada é gravado", async () => {
    const leader = await makeLeader();
    const other = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    const foreign = await addVisitor(other.id, { name: "Carla", date: addDays(today, -3) });
    await expect(setAttendance(leader.id, { date: today, present: [ana.id], visitors: [foreign.id] })).rejects.toMatchObject({ status: 422 });
    expect((await listVisitors(other.id))[0].visits).toEqual([addDays(today, -3)]);
    as(leader, "leader");
    expect((await call(attendanceRoute.PUT, "PUT", { date: today, present: [], visitors: [{ $ne: null }] })).status).toBe(422);
  });
});

describe("Vou ou Não vou no encontro", () => {
  async function group() {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode, "Ana Clara");
    const bruno = await makeDisciple(leader.inviteCode, "Bruno Lima");
    const carla = await makeDisciple(leader.inviteCode, "Carla Souza");
    const date = addDays(today, 2);
    const item = await addScheduleItem(leader.id, { title: "Célula", weekday: weekdayOf(date), time: "19:30", place: "Casa" });
    return { leader, ana, bruno, carla, date, item };
  }

  it("o discípulo responde e muda de ideia; o líder vê quem vai na pauta", async () => {
    const { leader, ana, bruno, date } = await group();
    expect(await getMyRsvp(ana.id, date)).toBeNull();
    await setRsvp(ana.id, { date, going: true });
    await setRsvp(bruno.id, { date, going: true });
    await setRsvp(bruno.id, { date, going: false });
    expect(await getMyRsvp(bruno.id, date)).toBe(false);
    expect(await getRsvpSummary(leader.id, date)).toEqual({ date, going: ["Ana Clara"], notGoing: ["Bruno Lima"], pending: ["Carla Souza"] });
    expect((await getMeetingAgenda(leader.id)).rsvp).toMatchObject({ date, going: ["Ana Clara"] });
    expect(await Rsvp.countDocuments()).toBe(2);
  });

  it("só para um dia de encontro do próprio grupo, de hoje em diante e não cancelado", async () => {
    const { leader, ana, date, item } = await group();
    await expect(setRsvp(ana.id, { date: addDays(date, 1), going: true })).rejects.toMatchObject({ status: 422 });
    await expect(setRsvp(ana.id, { date: addDays(date, -7), going: true })).rejects.toMatchObject({ status: 422 });
    await setScheduleSkip(leader.id, item.id, { date, skipped: true });
    await expect(setRsvp(ana.id, { date, going: true })).rejects.toMatchObject({ status: 422 });
    const loner = await makeDisciple(leader.inviteCode);
    await removeDisciple(leader.id, loner.id);
    await expect(setRsvp(loner.id, { date: addDays(date, 7), going: true })).rejects.toMatchObject({ status: 404 });
  });

  it("rota: 401 sem login, 403 para o líder, 422 com entrada inválida", async () => {
    const { leader, ana, date } = await group();
    expect((await call(rsvpRoute.PUT, "PUT", { date, going: true })).status).toBe(401);
    as(leader, "leader");
    expect((await call(rsvpRoute.PUT, "PUT", { date, going: true })).status).toBe(403);
    as(ana, "disciple");
    expect((await call(rsvpRoute.PUT, "PUT", { date, going: "sim" })).status).toBe(422);
    expect((await call(rsvpRoute.PUT, "PUT", { date: { $gt: "" }, going: true })).status).toBe(422);
    expect((await call(rsvpRoute.PUT, "PUT", { date, going: true })).json).toEqual({ date, going: true });
  });

  it("sair do grupo e apagar a conta levam as respostas junto", async () => {
    const { leader, ana, bruno, date } = await group();
    await setRsvp(ana.id, { date, going: true });
    await setRsvp(bruno.id, { date, going: true });
    await removeDisciple(leader.id, ana.id);
    expect(await Rsvp.countDocuments({ user: ana.id })).toBe(0);
    await deleteAccount(leader.id, { password: "senha1234" });
    expect(await Rsvp.countDocuments()).toBe(0);
  });
});

describe("hora do lembrete", () => {
  it("cada um recebe na sua hora, uma vez por dia; sem hora escolhida, às 20h", async () => {
    const { inviteCode } = await makeLeader();
    const cedo = await makeDisciple(inviteCode);
    const padrao = await makeDisciple(inviteCode);
    const tarde = await makeDisciple(inviteCode);
    const fez = await makeDisciple(inviteCode);
    await updateProfile(cedo.id, { reminderHour: 7 });
    await updateProfile(tarde.id, { reminderHour: 22 });
    await updateProfile(fez.id, { reminderHour: 7 });
    await saveTodayDevotional(fez.id, { done: true, passage: "João 1", reflection: "Deus falou comigo hoje cedo." });
    for (const [n, u] of [cedo, padrao, tarde, fez].entries()) await subscribePush(u.id, device(n));

    await sendDailyReminders(at(6));
    expect(sent(REMINDER.title)).toEqual([]);
    await sendDailyReminders(at(7));
    expect(sent(REMINDER.title)).toEqual(["0"]);
    await sendDailyReminders(at(9)); // o cron de 7h atrasou ou disparou de novo: ninguém recebe duas vezes
    expect(sent(REMINDER.title)).toEqual(["0"]);
    await sendDailyReminders(at(20));
    expect(sent(REMINDER.title)).toEqual(["0", "1"]);
    await sendDailyReminders(at(22));
    expect(sent(REMINDER.title)).toEqual(["0", "1", "2"]);
  });

  it("a véspera do encontro e o resumo saem uma vez só, mesmo com dois disparos depois das 20h", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    await subscribePush(ana.id, device(1));
    await addScheduleItem(leader.id, { weekday: weekdayOf(addDays(today, 1)), time: "19:30", place: "Casa" });
    expect(await sendDailyReminders(at(19))).not.toHaveProperty("meetings");
    expect(await sendDailyReminders(at(20))).toMatchObject({ meetings: 1 });
    expect(await sendDailyReminders(at(21))).not.toHaveProperty("meetings");
    expect(sent("Encontro amanhã")).toEqual(["1"]);
  });

  it("Minha conta: 20h por padrão; só horas entre 6h e 22h", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode);
    expect((await getAccount(ana.id)).reminderHour).toBe(20);
    as(ana, "disciple");
    expect((await call(meRoute.PATCH, "PATCH", { reminderHour: 7 })).json.reminderHour).toBe(7);
    for (const bad of [5, 23, 7.5, "7", null]) expect((await call(meRoute.PATCH, "PATCH", { reminderHour: bad })).status, String(bad)).toBe(422);
  });

  it("vercel.json tem um cron diário para cada hora oferecida (Brasília = UTC-3)", () => {
    const { crons } = JSON.parse(readFileSync("vercel.json", "utf8")) as { crons: { path: string; schedule: string }[] };
    expect(crons.every((c) => c.path === "/api/cron/reminders")).toBe(true);
    expect(crons.map((c) => (Number(c.schedule.split(" ")[1]) + 21) % 24)).toEqual([...REMINDER_HOURS]);
    expect(crons.every((c) => /^0 \d{1,2} \* \* \*$/.test(c.schedule))).toBe(true); // uma vez por dia: o limite do plano gratuito
  });
});

describe("jornada para o discípulo", () => {
  it("o discípulo vê as etapas marcadas e é avisado só da etapa nova", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode);
    await subscribePush(ana.id, device(1));
    await setJourneyStep(leader.id, ana.id, { step: "baptism", date: "2026-03-01" });
    await setJourneyStep(leader.id, ana.id, { step: "baptism", date: "2026-03-08" }); // corrigir a data não avisa de novo
    await setJourneyStep(leader.id, ana.id, { step: "faith", date: "2025-11-01" });
    expect((await getAccount(ana.id)).journey).toEqual([
      { step: "faith", date: "2025-11-01" },
      { step: "baptism", date: "2026-03-08" },
    ]);
    const notes = push.sendNotification.mock.calls.map(([, p]) => JSON.parse(p)).filter((p) => p.title === "Uma nova etapa na sua jornada");
    expect(notes.map((p) => p.body)).toEqual(["Batismo. Que alegria caminhar com você!", "Começou a caminhar com Jesus. Que alegria caminhar com você!"]);
    expect(await User.countDocuments()).toBe(2);
  });
});
