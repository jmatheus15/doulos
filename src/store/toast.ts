import { create } from "zustand";

/** Aviso curto no rodapé (ADR 0038). Com `undo`, a ação só vai para o servidor (`commit`) quando o aviso some. */
export interface Toast {
  id: number;
  message: string;
  undo?: () => void;
  commit?: () => void;
}

interface ToastState {
  toast: Toast | null;
  show: (toast: Omit<Toast, "id">) => void;
  /** O aviso sumiu (tempo, fechar, outra tela ou outro aviso): a ação pendente acontece. */
  dismiss: () => void;
  /** "Desfazer": a ação pendente não acontece. */
  undo: () => void;
}

let next = 0;

export const useToast = create<ToastState>()((set, get) => ({
  toast: null,
  show: (toast) => {
    get().toast?.commit?.(); // um aviso novo confirma o anterior
    set({ toast: { ...toast, id: ++next } });
  },
  dismiss: () => {
    const current = get().toast;
    set({ toast: null });
    current?.commit?.();
  },
  undo: () => {
    const current = get().toast;
    set({ toast: null });
    current?.undo?.();
  },
}));
