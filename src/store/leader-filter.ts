import { create } from "zustand";

export type StatusFilter = "all" | "done" | "pending";

interface LeaderFilterState {
  status: StatusFilter;
  query: string;
  setStatus: (status: StatusFilter) => void;
  setQuery: (query: string) => void;
}

// Estado só de UI (filtro do painel do líder); dados do servidor não passam por aqui.
export const useLeaderFilter = create<LeaderFilterState>()((set) => ({
  status: "all",
  query: "",
  setStatus: (status) => set({ status }),
  setQuery: (query) => set({ query }),
}));
