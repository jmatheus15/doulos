import { describe, expect, it } from "vitest";
import { useLeaderFilter } from "@/store/leader-filter";

describe("filtro do painel do líder (Zustand)", () => {
  it("começa em 'todos' e atualiza status e busca", () => {
    expect(useLeaderFilter.getState()).toMatchObject({ status: "all", query: "" });
    useLeaderFilter.getState().setStatus("pending");
    useLeaderFilter.getState().setQuery("ana");
    expect(useLeaderFilter.getState()).toMatchObject({ status: "pending", query: "ana" });
  });
});
