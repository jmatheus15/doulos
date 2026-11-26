import { describe, expect, it } from "vitest";
import { createPrayer, deletePrayer, listPrayers, togglePrayer } from "@/lib/services/prayers";
import { makeDisciple, makeLeader } from "./helpers";

describe("pedidos de oração (CRUD)", () => {
  it("cria, lista, marca como respondido e apaga", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);

    expect((await createPrayer(d.id, { text: "Pela saúde da minha mãe" })).ok).toBe(true);
    const [p] = await listPrayers(d.id);
    expect(p).toMatchObject({ text: "Pela saúde da minha mãe", answered: false });

    expect(await togglePrayer(d.id, p.id)).toBe(true);
    expect((await listPrayers(d.id))[0].answered).toBe(true);
    expect(await togglePrayer(d.id, p.id)).toBe(true);
    expect((await listPrayers(d.id))[0].answered).toBe(false);

    expect(await deletePrayer(d.id, p.id)).toBe(true);
    expect(await listPrayers(d.id)).toHaveLength(0);
  });

  it("recusa pedido vazio", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    expect((await createPrayer(d.id, { text: " " })).ok).toBe(false);
  });
});
