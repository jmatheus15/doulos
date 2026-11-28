import { describe, expect, it } from "vitest";
import { getDiscipleDetail } from "@/lib/services/group";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { getOverview, replyToDevotional, saveTodayDevotional, setAmen } from "@/lib/services/devotionals";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

async function setup(isPrivate = false) {
  const leader = await makeLeader();
  const d = await makeDisciple(leader.inviteCode);
  await saveTodayDevotional(d.id, { ...validDevotional, private: isPrivate });
  const { today } = await getOverview(d.id);
  return { leader, d, devId: today!.id };
}

describe("reflexão privada", () => {
  it("o discípulo continua lendo a própria reflexão privada", async () => {
    const { d } = await setup(true);
    const { today } = await getOverview(d.id);
    expect(today).toMatchObject({ private: true, reflection: validDevotional.reflection });
  });

  it("o líder vê que o dia foi feito, mas não o conteúdo", async () => {
    const { leader, d } = await setup(true);
    const detail = await getDiscipleDetail(leader.id, d.id);
    expect(detail!.streak.doneToday).toBe(true);
    expect(detail!.history[0]).toMatchObject({ private: true, reflection: "", passage: "" });
    expect(JSON.stringify(detail)).not.toContain(validDevotional.reflection);
  });

  it("reflexão não marcada continua visível para o líder", async () => {
    const { leader, d } = await setup(false);
    const detail = await getDiscipleDetail(leader.id, d.id);
    expect(detail!.history[0].reflection).toBe(validDevotional.reflection);
  });
});

describe("resposta do líder", () => {
  it("o líder responde e dá amém; o discípulo vê os dois", async () => {
    const { leader, d, devId } = await setup();
    expect((await replyToDevotional(leader.id, devId, { reply: "Que palavra! Vamos orar por isso." })).reply).toBe("Que palavra! Vamos orar por isso.");
    expect((await setAmen(leader.id, devId, { amen: true })).amen).toBe(true);
    const { today } = await getOverview(d.id);
    expect(today).toMatchObject({ reply: "Que palavra! Vamos orar por isso.", amen: true });
  });

  it("amém liga e desliga; repetir o mesmo valor não muda nada (idempotente)", async () => {
    const { leader, d, devId } = await setup();
    await setAmen(leader.id, devId, { amen: true });
    await setAmen(leader.id, devId, { amen: true });
    expect((await getOverview(d.id)).today!.amen).toBe(true);
    await setAmen(leader.id, devId, { amen: false });
    expect((await getOverview(d.id)).today!.amen).toBe(false);
  });

  it("recusa resposta vazia ou longa demais", async () => {
    const { leader, devId } = await setup();
    await expect(replyToDevotional(leader.id, devId, { reply: "  " })).rejects.toThrow(ValidationError);
    await expect(replyToDevotional(leader.id, devId, { reply: "a".repeat(501) })).rejects.toThrow(ValidationError);
    await expect(setAmen(leader.id, devId, { amen: "true" })).rejects.toThrow(ValidationError);
  });

  it("editar o devocional não apaga a resposta do líder", async () => {
    const { leader, d, devId } = await setup();
    await replyToDevotional(leader.id, devId, { reply: "Amém, irmão" });
    await saveTodayDevotional(d.id, { ...validDevotional, reflection: "Texto revisado depois da resposta." });
    expect((await getOverview(d.id)).today!.reply).toBe("Amém, irmão");
  });
});

describe("segurança da resposta", () => {
  it("líder de outro grupo não responde nem dá amém (IDOR)", async () => {
    const { devId } = await setup();
    const intruso = await makeLeader();
    await expect(replyToDevotional(intruso.id, devId, { reply: "invadindo" })).rejects.toThrow(NotFoundError);
    await expect(setAmen(intruso.id, devId, { amen: true })).rejects.toThrow(NotFoundError);
  });

  it("ninguém responde reflexão privada, nem o próprio líder", async () => {
    const { leader, d, devId } = await setup(true);
    await expect(replyToDevotional(leader.id, devId, { reply: "oi" })).rejects.toThrow(NotFoundError);
    await expect(setAmen(leader.id, devId, { amen: true })).rejects.toThrow(NotFoundError);
    expect((await getOverview(d.id)).today).toMatchObject({ reply: "", amen: false });
  });

  it("id com operador NoSQL é recusado", async () => {
    const { leader } = await setup();
    await expect(replyToDevotional(leader.id, { $ne: null }, { reply: "x" })).rejects.toThrow(NotFoundError);
    await expect(setAmen(leader.id, { $gt: "" }, { amen: true })).rejects.toThrow(NotFoundError);
  });

  it("discípulo não consegue responder usando o próprio id como 'líder'", async () => {
    const { d, devId } = await setup();
    await expect(replyToDevotional(d.id, devId, { reply: "auto-elogio" })).rejects.toThrow(NotFoundError);
  });
});
