import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { createPrayer, deletePrayer, listPrayers, setPrayerAnswered } from "@/lib/services/prayers";
import { makeDisciple, makeLeader } from "./helpers";

describe("pedidos de oração (CRUD)", () => {
  it("cria, lista, marca como respondido e apaga", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);

    expect(await createPrayer(d.id, { text: "Pela saúde da minha mãe" })).toMatchObject({ text: "Pela saúde da minha mãe", answered: false });
    const [p] = await listPrayers(d.id);
    expect(p).toMatchObject({ text: "Pela saúde da minha mãe", answered: false });

    expect((await setPrayerAnswered(d.id, p.id, { answered: true })).answered).toBe(true);
    expect((await listPrayers(d.id))[0].answered).toBe(true);
    expect((await setPrayerAnswered(d.id, p.id, { answered: false })).answered).toBe(false);
    expect((await listPrayers(d.id))[0].answered).toBe(false);

    await deletePrayer(d.id, p.id);
    expect(await listPrayers(d.id)).toHaveLength(0);
  });

  it("recusa pedido vazio", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    await expect(createPrayer(d.id, { text: " " })).rejects.toThrow(ValidationError);
    await expect(setPrayerAnswered(d.id, "000000000000000000000000", { answered: "sim" })).rejects.toThrow(ValidationError);
  });
});
