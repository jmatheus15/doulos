/** Avisos de cuidado por push (ADR 0027): quem recebe, quando e sem conteúdo privado na tela de bloqueio. */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

const push = vi.hoisted(() => ({ setVapidDetails: vi.fn(), sendNotification: vi.fn() }));
vi.mock("web-push", () => push);

const { replyToDevotional, saveTodayDevotional, setAmen } = await import("@/lib/services/devotionals");
const { createPrayer, setPraying } = await import("@/lib/services/prayers");
const { sendDailyReminders, subscribePush } = await import("@/lib/services/reminders");
const { addDays, dayKey } = await import("@/lib/dates");
const { User } = await import("@/models/User");

const device = (n: number) => ({
  endpoint: `https://fcm.googleapis.com/fcm/send/aparelho-${n}`,
  keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" },
});

/** Notificações enviadas: [aparelho, conteúdo]. */
const sent = () => push.sendNotification.mock.calls.map(([sub, body]) => [sub.endpoint.split("-").at(-1), JSON.parse(body)]);

beforeEach(() => {
  push.sendNotification.mockReset().mockResolvedValue({ statusCode: 201 });
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "chave-publica-de-teste";
  process.env.VAPID_PRIVATE_KEY = "chave-privada-de-teste";
  process.env.VAPID_SUBJECT = "https://doulos-sigma.vercel.app";
});

async function group() {
  const leader = await makeLeader("Pr. Marcos");
  const ana = await makeDisciple(leader.inviteCode, "Ana Clara");
  const bruno = await makeDisciple(leader.inviteCode, "Bruno Lima");
  await subscribePush(leader.id, device(0));
  await subscribePush(ana.id, device(1));
  await subscribePush(bruno.id, device(2));
  return { leader, ana, bruno };
}

describe("avisos de cuidado", () => {
  it("resposta e amém do líder avisam só o discípulo; retirar o amém não avisa", async () => {
    const { leader, ana } = await group();
    const dev = await saveTodayDevotional(ana.id, validDevotional);
    await replyToDevotional(leader.id, dev.id, { reply: "Que bom ver você crescendo!" });
    await setAmen(leader.id, dev.id, { amen: true });
    await setAmen(leader.id, dev.id, { amen: false });
    expect(sent()).toEqual([
      ["1", { title: "Pr. Marcos respondeu sua reflexão", body: "Toque para ver no seu diário.", url: "/discipulo/diario" }],
      ["1", { title: "Pr. Marcos disse amém à sua reflexão", body: "Toque para ver no seu diário.", url: "/discipulo/diario" }],
    ]);
    expect(JSON.stringify(sent())).not.toContain("crescendo"); // a resposta não vai para a tela de bloqueio
  });

  it("começar a orar avisa o autor uma vez; tocar de novo ou parar não avisa", async () => {
    const { ana, bruno } = await group();
    const p = await createPrayer(ana.id, { text: "Pela saúde da minha avó", visibility: "group" });
    push.sendNotification.mockClear();
    await setPraying(bruno.id, p.id, { praying: true });
    await setPraying(bruno.id, p.id, { praying: true });
    await setPraying(bruno.id, p.id, { praying: false });
    expect(sent()).toEqual([["1", { title: "Bruno Lima está orando pelo seu pedido", body: "Toque para ver.", url: "/discipulo/oracao" }]]);
  });

  it("orar pelo próprio pedido não avisa ninguém", async () => {
    const { ana } = await group();
    const p = await createPrayer(ana.id, { text: "Por um emprego novo", visibility: "group" });
    push.sendNotification.mockClear();
    await setPraying(ana.id, p.id, { praying: true });
    expect(sent()).toEqual([]);
  });

  it("pedido novo avisa o líder, sem o texto do pedido (pode ser \"só para o líder\")", async () => {
    const { ana } = await group();
    await createPrayer(ana.id, { text: "Pela conversão do meu pai", visibility: "leader" });
    expect(sent()).toEqual([["0", { title: "Ana Clara fez um pedido de oração", body: "Toque para ver e orar.", url: "/lider/oracao" }]]);
  });

  it("sem as chaves de push, as ações funcionam e nada é enviado", async () => {
    delete process.env.VAPID_PRIVATE_KEY;
    const { ana } = await group();
    await expect(createPrayer(ana.id, { text: "Pedido sem push", visibility: "group" })).resolves.toMatchObject({ text: "Pedido sem push" });
    expect(push.sendNotification).not.toHaveBeenCalled();
  });

  it("falha do serviço de push não quebra a ação", async () => {
    const { ana } = await group();
    push.sendNotification.mockRejectedValue(Object.assign(new Error("push fora do ar"), { statusCode: 500 }));
    await expect(createPrayer(ana.id, { text: "Pedido com push quebrado", visibility: "group" })).resolves.toMatchObject({ answered: false });
  });

  it("véspera do encontro: o grupo inteiro recebe, líder incluído; outro dia, ninguém", async () => {
    const { leader, ana } = await group();
    await saveTodayDevotional(ana.id, validDevotional); // não entra no lembrete de devocional
    const other = await makeLeader();
    await subscribePush(other.id, device(9));
    await User.updateOne({ _id: leader.id }, { $set: { meeting: { date: addDays(dayKey(), 1), time: "19:30", place: "Casa do Pr. Marcos" } } });
    await User.updateOne({ _id: other.id }, { $set: { meeting: { date: addDays(dayKey(), 2), time: "20:00", place: "Igreja" } } });

    expect(await sendDailyReminders(new Date(`${dayKey()}T23:30:00Z`))).toMatchObject({ meetings: 1 }); // 20h30 em Brasília
    const meeting = sent().filter(([, p]) => p.title === "Encontro amanhã");
    expect(meeting.map(([d]) => d).sort()).toEqual(["0", "1", "2"]);
    expect(meeting[0][1]).toEqual({ title: "Encontro amanhã", body: "Às 19:30, em Casa do Pr. Marcos.", url: "/" });
  });
});
