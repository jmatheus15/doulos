import { describe, expect, it } from "vitest";
import { dayKey } from "@/lib/dates";
import { getOverview, saveTodayDevotional } from "@/lib/services/devotionals";
import { Devotional } from "@/models/Devotional";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

describe("devocional diário", () => {
  it("registra o devocional de hoje e inicia a streak", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    expect((await saveTodayDevotional(d.id, validDevotional)).ok).toBe(true);

    const o = await getOverview(d.id);
    expect(o.today?.reflection).toBe(validDevotional.reflection);
    expect(o.streak.current).toBe(1);
    expect(o.streak.doneToday).toBe(true);
    expect(o.week.at(-1)?.done).toBe(true);
  });

  it("exige marcar o checkbox", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    const res = await saveTodayDevotional(d.id, { ...validDevotional, done: undefined });
    expect(res).toEqual({ ok: false, message: "Marque que você fez o devocional" });
  });

  it("exige escrever o que Deus falou", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    expect((await saveTodayDevotional(d.id, { ...validDevotional, reflection: "   " })).ok).toBe(false);
  });

  it("salvar de novo no mesmo dia edita, não duplica", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    await saveTodayDevotional(d.id, validDevotional);
    await saveTodayDevotional(d.id, { ...validDevotional, reflection: "Texto atualizado de hoje." });
    expect(await Devotional.countDocuments({ user: d.id, date: dayKey() })).toBe(1);
    expect((await getOverview(d.id)).today?.reflection).toBe("Texto atualizado de hoje.");
  });
});
