import { describe, expect, it } from "vitest";
import { getDiscipleDetail, getLeaderDashboard } from "@/lib/services/group";
import { saveTodayDevotional } from "@/lib/services/devotionals";
import { createPrayer } from "@/lib/services/prayers";
import { makeDisciple, makeLeader, validDevotional } from "./helpers";

describe("painel do líder", () => {
  it("mostra quem fez e quem não fez o devocional hoje", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode, "Ana");
    await makeDisciple(leader.inviteCode, "Bruno");
    await saveTodayDevotional(ana.id, validDevotional);

    const { inviteCode, disciples } = await getLeaderDashboard(leader.id);
    expect(inviteCode).toBe(leader.inviteCode);
    expect(disciples.map((d) => [d.name, d.doneToday, d.streak])).toEqual([
      ["Ana", true, 1],
      ["Bruno", false, 0],
    ]);
  });

  it("líder vê o devocional e os pedidos de oração do discípulo", async () => {
    const leader = await makeLeader();
    const ana = await makeDisciple(leader.inviteCode, "Ana");
    await saveTodayDevotional(ana.id, validDevotional);
    await createPrayer(ana.id, { text: "Emprego novo" });

    const detail = await getDiscipleDetail(leader.id, ana.id);
    expect(detail?.name).toBe("Ana");
    expect(detail?.history[0].reflection).toBe(validDevotional.reflection);
    expect(detail?.prayers[0].text).toBe("Emprego novo");
  });
});
