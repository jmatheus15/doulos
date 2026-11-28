import { describe, expect, it } from "vitest";
import { createPrayer, listGroupPrayers, listLeaderPrayers, listPrayers } from "@/lib/services/prayers";
import { ValidationError } from "@/lib/errors";
import { Prayer } from "@/models/Prayer";
import { makeDisciple, makeLeader } from "./helpers";

describe("visibilidade do pedido de oração", () => {
  it("sem escolher, o pedido vai só para o líder", async () => {
    const { inviteCode } = await makeLeader();
    const d = await makeDisciple(inviteCode);
    await createPrayer(d.id, { text: "Pedido discreto" });
    expect((await listPrayers(d.id))[0].visibility).toBe("leader");
  });

  it("pedido do grupo aparece no mural; pedido só para o líder não", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode, "Ana");
    const bruno = await makeDisciple(inviteCode, "Bruno");
    await createPrayer(ana.id, { text: "Pela minha família", visibility: "group" });
    await createPrayer(ana.id, { text: "Assunto pessoal", visibility: "leader" });

    const mural = await listGroupPrayers(bruno.id);
    expect(mural.map((p) => [p.author, p.text])).toEqual([["Ana", "Pela minha família"]]);
  });

  it("o líder vê os dois tipos, com o autor", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode, "Ana");
    await createPrayer(ana.id, { text: "Para o grupo", visibility: "group" });
    await createPrayer(ana.id, { text: "Só para você", visibility: "leader" });
    const list = await listLeaderPrayers(leader.id);
    expect(list.map((p) => p.visibility).sort()).toEqual(["group", "leader"]);
    expect(list.every((p) => p.author === "Ana")).toBe(true);
  });

  it("pedido antigo sem o campo conta como só para o líder", async () => {
    const { inviteCode } = await makeLeader();
    const ana = await makeDisciple(inviteCode);
    const bruno = await makeDisciple(inviteCode);
    await Prayer.collection.insertOne({ user: (await Prayer.db.model("User").findById(ana.id))!._id, text: "antigo", answered: false, createdAt: new Date() });
    expect(await listGroupPrayers(bruno.id)).toHaveLength(0);
    expect((await listPrayers(ana.id))[0].visibility).toBe("leader");
  });
});

describe("segurança do mural", () => {
  it("pedido de outro grupo nunca aparece no mural", async () => {
    const liderA = await makeLeader();
    const liderB = await makeLeader();
    const a = await makeDisciple(liderA.inviteCode);
    const b = await makeDisciple(liderB.inviteCode);
    await createPrayer(a.id, { text: "Grupo A", visibility: "group" });
    expect(await listGroupPrayers(b.id)).toHaveLength(0);
    expect(await listLeaderPrayers(liderB.id)).toHaveLength(0);
  });

  it("líder não tem mural de discípulo (não é membro de grupo)", async () => {
    const leader = await makeLeader();
    const a = await makeDisciple(leader.inviteCode);
    await createPrayer(a.id, { text: "Para o grupo", visibility: "group" });
    expect(await listGroupPrayers(leader.id)).toHaveLength(0);
  });

  it("visibilidade inventada é recusada", async () => {
    const { inviteCode } = await makeLeader();
    const a = await makeDisciple(inviteCode);
    await expect(createPrayer(a.id, { text: "Pedido", visibility: "public" })).rejects.toThrow(ValidationError);
    await expect(createPrayer(a.id, { text: "Pedido", visibility: { $ne: null } })).rejects.toThrow(ValidationError);
  });
});
