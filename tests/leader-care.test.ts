/**
 * Acompanhamento pelo líder: caixa "Para responder" (ADR 0041), motivos de cuidado e "Quero conversar" (ADR 0042),
 * próximos passos e aniversários (ADR 0043), jornada (ADR 0044), pauta e registro do encontro (ADR 0045),
 * resumo de domingo (ADR 0046) e tendência do grupo (ADR 0047).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

const push = vi.hoisted(() => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
vi.mock("web-push", () => push);

const { addDays, dayKey } = await import("@/lib/dates");
const { getOverview, replyToDevotional, saveTodayDevotional, setHighlight } = await import("@/lib/services/devotionals");
const { addPrayerUpdate, createPrayer, setPrayerAnswered, setPraying } = await import("@/lib/services/prayers");
const { completeLesson } = await import("@/lib/services/trail");
const { getCareAlerts, getInbox, markInboxSeen, nextBirthday, upcomingBirthdays } = await import("@/lib/services/leader-today");
const { cancelTalk, requestTalk, resolveTalk } = await import("@/lib/services/talk");
const { addNote, listFollowUps, setNoteDone } = await import("@/lib/services/notes");
const { setJourneyStep } = await import("@/lib/services/journey");
const { getDiscipleDetail, getLeaderDashboard } = await import("@/lib/services/group");
const { getMeetingAgenda } = await import("@/lib/services/meeting");
const { getAttendanceMeeting, setAttendance } = await import("@/lib/services/attendance");
const { getGroupTrend } = await import("@/lib/services/report");
const { digestText, subscribePush } = await import("@/lib/services/reminders");
const { getAccount, updateProfile } = await import("@/lib/services/users");
const { Attendance } = await import("@/models/Attendance");
const { Devotional } = await import("@/models/Devotional");
const { Prayer } = await import("@/models/Prayer");
const { User } = await import("@/models/User");

const today = dayKey();
const daysAgo = (n: number) => addDays(today, -n);
const reflection = "Deus me lembrou de permanecer nele todos os dias.";
const devOn = (user: string, date: string, extra: object = {}) => Devotional.create({ user, date, reflection, ...extra });
const backdate = (id: string, days: number) =>
  User.collection.updateOne({ _id: new User.base.Types.ObjectId(id) }, { $set: { createdAt: new Date(Date.now() - days * 86_400_000) } });

async function group() {
  const leader = await makeLeader("Pr. Marcos");
  const ana = await makeDisciple(leader.inviteCode, "Ana Clara");
  const bruno = await makeDisciple(leader.inviteCode, "Bruno Lima");
  return { leader, ana, bruno };
}

beforeEach(() => {
  push.sendNotification.mockReset().mockResolvedValue({ statusCode: 201 });
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "chave-publica-de-teste";
  process.env.VAPID_PRIVATE_KEY = "chave-privada-de-teste";
  process.env.VAPID_SUBJECT = "https://doulos-sigma.vercel.app";
});

describe("caixa Para responder", () => {
  it("reflexão nova entra; responder tira; reflexão privada nunca entra", async () => {
    const { leader, ana, bruno } = await group();
    const dev = await saveTodayDevotional(ana.id, validDevotional);
    await saveTodayDevotional(bruno.id, { ...validDevotional, private: true });
    let inbox = await getInbox(leader.id);
    expect(inbox).toHaveLength(1);
    expect(inbox[0]).toMatchObject({ kind: "devotional", id: dev.id, discipleName: "Ana Clara", reflection: validDevotional.reflection });
    expect(JSON.stringify(inbox)).not.toContain(bruno.id); // nem o id do privado sai

    await replyToDevotional(leader.id, dev.id, { reply: "Amém!" });
    inbox = await getInbox(leader.id);
    expect(inbox).toEqual([]);
  });

  it("pedido entra; o líder orando tira; atualização e resposta trazem de volta", async () => {
    const { leader, ana } = await group();
    const p = await createPrayer(ana.id, { text: "Pela entrevista de emprego", visibility: "leader" });
    expect((await getInbox(leader.id)).map((i) => i.kind)).toEqual(["prayer"]);
    await setPraying(leader.id, p.id, { praying: true });
    expect(await getInbox(leader.id)).toEqual([]);

    await addPrayerUpdate(ana.id, p.id, { text: "Passei para a segunda fase!" });
    expect(await getInbox(leader.id)).toMatchObject([{ kind: "prayer", update: "Passei para a segunda fase!", prayingByMe: true }]);
    await markInboxSeen(leader.id, { kind: "prayer", id: p.id });
    await setPrayerAnswered(ana.id, p.id, { answered: true });
    expect(await getInbox(leader.id)).toMatchObject([{ kind: "prayer", answered: true }]);
  });

  it("lição concluída entra com o título do grupo; 'tudo visto' limpa a caixa", async () => {
    const { leader, ana } = await group();
    await completeLesson(ana.id, "quem-e-jesus", { answer: "Ele é o Filho de Deus que me salvou." });
    await saveTodayDevotional(ana.id, validDevotional);
    const inbox = await getInbox(leader.id);
    expect(inbox.find((i) => i.kind === "lesson")).toMatchObject({ title: "Quem é Jesus", answer: "Ele é o Filho de Deus que me salvou." });
    await markInboxSeen(leader.id, { all: true });
    expect(await getInbox(leader.id)).toEqual([]);
  });

  it("o que tem mais de 14 dias não entra, mesmo gravado agora (importação)", async () => {
    const { leader, ana } = await group();
    const old = await devOn(ana.id, daysAgo(20));
    await Devotional.collection.updateOne({ _id: old._id }, { $set: { updatedAt: new Date(Date.now() - 20 * 86_400_000) } });
    await devOn(ana.id, daysAgo(30)); // updatedAt de agora, mas o dia é antigo
    expect(await getInbox(leader.id)).toEqual([]);
  });

  it("ataque: item de outro grupo ou reflexão privada respondem 404; id malicioso é recusado", async () => {
    const { leader, ana } = await group();
    const other = await makeLeader();
    const dev = await saveTodayDevotional(ana.id, validDevotional);
    await expect(markInboxSeen(other.id, { kind: "devotional", id: dev.id })).rejects.toMatchObject({ status: 404 });
    await Devotional.updateOne({ _id: dev.id }, { $set: { private: true } });
    await expect(markInboxSeen(leader.id, { kind: "devotional", id: dev.id })).rejects.toMatchObject({ status: 404 });
    await expect(markInboxSeen(leader.id, { kind: "devotional", id: { $ne: null } })).rejects.toMatchObject({ status: 422 });
    await expect(markInboxSeen(leader.id, { kind: "user", id: dev.id })).rejects.toMatchObject({ status: 422 });
    await expect(markInboxSeen(leader.id, { all: "yes" })).rejects.toMatchObject({ status: 422 });
  });
});

describe("destaque para o encontro", () => {
  it("o líder destaca; o discípulo não vê o destaque; reflexão privada não pode ser destacada", async () => {
    const { leader, ana, bruno } = await group();
    const dev = await saveTodayDevotional(ana.id, validDevotional);
    expect(await setHighlight(leader.id, dev.id, { highlight: true })).toMatchObject({ highlight: true });
    expect((await getOverview(ana.id)).today).not.toHaveProperty("highlight");
    const priv = await saveTodayDevotional(bruno.id, { ...validDevotional, private: true });
    await expect(setHighlight(leader.id, priv.id, { highlight: true })).rejects.toMatchObject({ status: 404 });
    await expect(setHighlight((await makeLeader()).id, dev.id, { highlight: true })).rejects.toMatchObject({ status: 404 });
  });
});

describe("motivos de cuidado", () => {
  it("sumiu (com a sequência que tinha), entrou e não começou, faltou aos encontros e pedido sem notícia", async () => {
    const { leader, ana, bruno } = await group();
    const carla = await makeDisciple(leader.inviteCode, "Carla Souza");
    const dani = await makeDisciple(leader.inviteCode, "Daniel Rocha");
    for (let n = 5; n <= 25; n++) await devOn(ana.id, daysAgo(n)); // 21 dias seguidos, parou há 5
    await backdate(bruno.id, 10); // entrou há 10 dias e nunca fez
    await devOn(carla.id, today);
    await devOn(dani.id, today);
    await backdate(carla.id, 60);
    await Attendance.create({ leader: leader.id, date: daysAgo(14), present: [dani.id] });
    await Attendance.create({ leader: leader.id, date: daysAgo(7), present: [dani.id] });
    const p = await Prayer.create({ user: dani.id, text: "Pela restauração do meu casamento", visibility: "leader" });
    await Prayer.collection.updateOne({ _id: p._id }, { $set: { createdAt: new Date(Date.now() - 40 * 86_400_000) } });

    const alerts = await getCareAlerts(leader.id);
    const of = (id: string) => alerts.find((a) => a.id === id)?.reasons;
    expect(of(ana.id)).toEqual([{ kind: "missing", days: 5, streak: 21 }]);
    expect(of(bruno.id)?.[0]).toEqual({ kind: "new", days: 10 });
    expect(of(carla.id)).toEqual([{ kind: "absent", meetings: 2 }]);
    expect(of(dani.id)).toEqual([{ kind: "prayer", days: 40, text: "Pela restauração do meu casamento" }]);
  });

  it("quem entrou depois dos encontros não conta como faltoso; quem pediu conversa vem primeiro", async () => {
    const { leader, ana, bruno } = await group();
    await devOn(ana.id, today);
    await devOn(bruno.id, daysAgo(4));
    await Attendance.create({ leader: leader.id, date: daysAgo(30), present: [] });
    await Attendance.create({ leader: leader.id, date: daysAgo(20), present: [] });
    await requestTalk(ana.id, { note: "Estou passando por uma fase difícil" });
    const alerts = await getCareAlerts(leader.id);
    expect(alerts.map((a) => a.name)).toEqual(["Ana Clara", "Bruno Lima"]);
    expect(alerts[0].reasons).toEqual([expect.objectContaining({ kind: "talk", note: "Estou passando por uma fase difícil" })]);
    expect(alerts[1].reasons).toEqual([{ kind: "missing", days: 4, streak: 1 }]);
  });
});

describe("dados antigos", () => {
  it("pedido salvo antes das atualizações (sem as listas no banco) não quebra o painel", async () => {
    const { leader, ana } = await group();
    await Prayer.collection.insertOne({ user: new User.base.Types.ObjectId(ana.id), text: "Pedido antigo", answered: false, createdAt: new Date(Date.now() - 45 * 86_400_000), updatedAt: new Date() });
    expect((await getInbox(leader.id))[0]).toMatchObject({ kind: "prayer", update: null, prayingByMe: false });
    expect((await getCareAlerts(leader.id)).find((a) => a.id === ana.id)?.reasons).toContainEqual({ kind: "prayer", days: 45, text: "Pedido antigo" });
  });
});

describe("Quero conversar", () => {
  it("avisa o líder uma vez, sem o recado na tela de bloqueio; pedir de novo só troca o recado", async () => {
    const { leader, ana } = await group();
    await subscribePush(leader.id, { endpoint: "https://fcm.googleapis.com/fcm/send/lider", keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" } });
    const first = await requestTalk(ana.id, { note: "Briguei com meus pais" });
    const again = await requestTalk(ana.id, { note: "Pode ser depois do culto?" });
    expect(again.at).toBe(first.at);
    expect(push.sendNotification).toHaveBeenCalledOnce();
    const body = push.sendNotification.mock.calls[0][1];
    expect(JSON.parse(body)).toEqual({ title: "Ana Clara quer conversar com você", body: "Toque para ver no seu painel.", url: "/lider" });
    expect(body).not.toContain("pais");
    expect((await getAccount(ana.id)).talkRequest).toMatchObject({ note: "Pode ser depois do culto?" });
  });

  it("o discípulo desiste ou o líder resolve; outro líder recebe 404; sem grupo não dá para pedir", async () => {
    const { leader, ana } = await group();
    await requestTalk(ana.id, {});
    await expect(resolveTalk((await makeLeader()).id, ana.id)).rejects.toMatchObject({ status: 404 });
    await resolveTalk(leader.id, ana.id);
    expect((await getAccount(ana.id)).talkRequest).toBeNull();
    await requestTalk(ana.id, {});
    await cancelTalk(ana.id);
    expect((await getAccount(ana.id)).talkRequest).toBeNull();
    await User.updateOne({ _id: ana.id }, { $unset: { leader: 1 } });
    await expect(requestTalk(ana.id, {})).rejects.toMatchObject({ status: 422 });
    await expect(requestTalk(ana.id, { note: "x".repeat(301) })).rejects.toMatchObject({ status: 422 });
  });
});

describe("aniversários", () => {
  it("próximo aniversário: hoje conta, 29/02 vira 28/02 fora do ano bissexto", () => {
    expect(nextBirthday("1990-12-13", "2026-12-13")).toBe("2026-12-13");
    expect(nextBirthday("1990-12-12", "2026-12-13")).toBe("2027-12-12");
    expect(nextBirthday("2000-02-29", "2026-12-13")).toBe("2027-02-28");
    expect(nextBirthday("2000-02-29", "2027-12-13")).toBe("2028-02-29");
  });

  it("o discípulo informa (ou apaga) a data; o líder vê os próximos 14 dias; data no futuro é recusada", async () => {
    const { leader, ana, bruno } = await group();
    await updateProfile(ana.id, { birthDate: `1995-${addDays(today, 3).slice(5)}` });
    await updateProfile(bruno.id, { birthDate: `1990-${addDays(today, 40).slice(5)}` });
    expect(await upcomingBirthdays(leader.id)).toEqual([{ id: ana.id, name: "Ana Clara", date: addDays(today, 3), inDays: 3 }]);
    await updateProfile(ana.id, { birthDate: "" });
    expect((await getAccount(ana.id)).birthDate).toBeNull();
    await expect(updateProfile(ana.id, { birthDate: addDays(today, 1) })).rejects.toMatchObject({ status: 422 });
    await expect(updateProfile(ana.id, { birthDate: "1995-02-30" })).rejects.toMatchObject({ status: 422 });
    await expect(updateProfile(ana.id, { birthDate: { $gt: "" } })).rejects.toMatchObject({ status: 422 });
  });
});

describe("próximos passos", () => {
  it("anotação com data aparece no painel até ser feita; data no passado é recusada", async () => {
    const { leader, ana } = await group();
    const note = await addNote(leader.id, ana.id, { text: "Perguntar como foi a conversa com o pai", followUpOn: addDays(today, 2) });
    await addNote(leader.id, ana.id, { text: "Sem data" });
    await addNote(leader.id, ana.id, { text: "Daqui a um mês", followUpOn: addDays(today, 30) });
    expect(await listFollowUps(leader.id)).toEqual([
      { noteId: note.id, discipleId: ana.id, name: "Ana Clara", text: "Perguntar como foi a conversa com o pai", followUpOn: addDays(today, 2) },
    ]);
    expect(await setNoteDone(leader.id, ana.id, note.id, { done: true })).toMatchObject({ done: true });
    expect(await listFollowUps(leader.id)).toEqual([]);
    await expect(addNote(leader.id, ana.id, { text: "Ontem", followUpOn: daysAgo(1) })).rejects.toMatchObject({ status: 422 });
    await expect(setNoteDone((await makeLeader()).id, ana.id, note.id, { done: true })).rejects.toMatchObject({ status: 404 });
    await expect(setNoteDone(leader.id, ana.id, note.id, { done: "sim" })).rejects.toMatchObject({ status: 422 });
  });
});

describe("jornada e linha do tempo", () => {
  it("o líder marca e tira etapas; a linha do tempo junta entrada, devocional, etapas, lições e respostas", async () => {
    const { leader, ana } = await group();
    await setJourneyStep(leader.id, ana.id, { step: "baptism", date: daysAgo(10) });
    expect(await setJourneyStep(leader.id, ana.id, { step: "faith", date: daysAgo(100) })).toEqual([
      { step: "faith", date: daysAgo(100) },
      { step: "baptism", date: daysAgo(10) },
    ]);
    expect(await setJourneyStep(leader.id, ana.id, { step: "faith", date: "" })).toEqual([{ step: "baptism", date: daysAgo(10) }]);
    await devOn(ana.id, daysAgo(5));
    await completeLesson(ana.id, "quem-e-jesus", { answer: "O Filho de Deus." });
    const p = await createPrayer(ana.id, { text: "Pela cirurgia da minha mãe" });
    await setPrayerAnswered(ana.id, p.id, { answered: true });

    const d = (await getDiscipleDetail(leader.id, ana.id))!;
    expect(d.journey).toEqual([{ step: "baptism", date: daysAgo(10) }]);
    expect(d.timeline.map((t) => t.kind).sort()).toEqual(["first_devotional", "joined", "journey", "lesson", "prayer_answered"]);
    expect(d.timeline.find((t) => t.kind === "journey")?.text).toBe("Batismo");
  });

  it("ataque: etapa inventada, data futura e discípulo de outro grupo", async () => {
    const { leader, ana } = await group();
    await expect(setJourneyStep(leader.id, ana.id, { step: "pastor", date: today })).rejects.toMatchObject({ status: 422 });
    await expect(setJourneyStep(leader.id, ana.id, { step: "baptism", date: addDays(today, 1) })).rejects.toMatchObject({ status: 422 });
    await expect(setJourneyStep((await makeLeader()).id, ana.id, { step: "baptism", date: today })).rejects.toMatchObject({ status: 404 });
  });
});

describe("encontro: registro e pauta", () => {
  it("registro do encontro fica guardado; marcar a presença de novo não apaga", async () => {
    const { leader, ana } = await group();
    await User.updateOne({ _id: leader.id }, { $set: { meeting: { date: today, time: "19:30", place: "Casa do Pr. Marcos" } } });
    await setAttendance(leader.id, { date: today, present: [ana.id], summary: "Estudamos João 15 e combinamos o retiro." });
    await setAttendance(leader.id, { date: today, present: [] });
    expect(await getAttendanceMeeting(leader.id)).toMatchObject({ present: [], summary: "Estudamos João 15 e combinamos o retiro." });
    await expect(setAttendance(leader.id, { date: today, present: [], summary: "x".repeat(2001) })).rejects.toMatchObject({ status: 422 });
  });

  it("pauta: pedidos do grupo separados dos só para o líder, destaques, lições da semana e quem faltou", async () => {
    const { leader, ana, bruno } = await group();
    await User.updateOne({ _id: leader.id }, { $set: { meeting: { date: addDays(today, 3), time: "19:30", place: "Igreja" } } });
    await backdate(bruno.id, 30); // já estava no grupo no último encontro
    await Attendance.create({ leader: leader.id, date: daysAgo(4), present: [ana.id], summary: "Falamos sobre perdão." });
    await createPrayer(ana.id, { text: "Pela viagem da família", visibility: "group" });
    await createPrayer(bruno.id, { text: "Pela minha ansiedade", visibility: "leader" });
    const dev = await saveTodayDevotional(ana.id, validDevotional);
    await setHighlight(leader.id, dev.id, { highlight: true });
    await completeLesson(bruno.id, "quem-e-jesus", { answer: "O Filho de Deus." });

    const agenda = await getMeetingAgenda(leader.id);
    expect(agenda.meeting).toEqual({ date: addDays(today, 3), time: "19:30", place: "Igreja" });
    expect(agenda.last).toEqual({ date: daysAgo(4), summary: "Falamos sobre perdão.", absent: ["Bruno Lima"] });
    expect(agenda.groupPrayers.map((p) => p.text)).toEqual(["Pela viagem da família"]);
    expect(agenda.leaderPrayers.map((p) => p.text)).toEqual(["Pela minha ansiedade"]);
    expect(agenda.highlights).toMatchObject([{ id: dev.id, name: "Ana Clara", reflection: validDevotional.reflection }]);
    expect(agenda.lessons).toEqual([{ title: "Quem é Jesus", names: ["Bruno Lima"] }]);

    // Outro líder não vê nada deste grupo
    const other = await getMeetingAgenda((await makeLeader()).id);
    expect(JSON.stringify(other)).not.toMatch(/Ana|Bruno|viagem|ansiedade/);
  });
});

describe("painel do líder", () => {
  it("cartão do discípulo traz os 7 dias; a tendência conta constância e presença por semana", async () => {
    const { leader, ana, bruno } = await group();
    await devOn(ana.id, today);
    await devOn(ana.id, daysAgo(1));
    await devOn(bruno.id, daysAgo(8));
    await Attendance.create({ leader: leader.id, date: daysAgo(2), present: [ana.id] });
    const dash = await getLeaderDashboard(leader.id);
    expect(dash.disciples.find((d) => d.id === ana.id)?.week).toEqual([false, false, false, false, false, true, true]);

    const { weeks } = await getGroupTrend(leader.id);
    expect(weeks).toHaveLength(12);
    expect(weeks.at(-1)).toMatchObject({ end: today, constancy: 2 / 14, attendance: 0.5 });
    expect(weeks.at(-2)).toMatchObject({ constancy: 1 / 14, attendance: null });
  });

  it("resumo de domingo: conta sem nomes; nada pendente e sem encontro = sem aviso", () => {
    const empty = { alerts: [], inbox: [], followUps: [], birthdays: [], visits: [], visitors: [] };
    expect(digestText(empty, null, "2026-12-13")).toBe("");
    const text = digestText(
      {
        ...empty,
        inbox: [{} as never, {} as never, {} as never],
        alerts: [{ id: "1", name: "Ana Clara", reasons: [{ kind: "missing", days: 4, streak: 9 }] }],
      },
      { date: "2026-12-16", time: "19:30", place: "Igreja" },
      "2026-12-13",
    );
    expect(text).toBe("3 itens para responder, 1 pessoa precisa de atenção. Encontro quarta-feira, 16 de dezembro, às 19:30.");
    expect(text).not.toContain("Ana");
  });
});
