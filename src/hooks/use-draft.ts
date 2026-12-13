"use client";

import { useState, useSyncExternalStore } from "react";

const PREFIX = "doulos:draft:";

const read = (key: string) => {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null; // navegação anônima ou armazenamento bloqueado: segue sem rascunho
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, value);
  } catch {
    // armazenamento cheio ou bloqueado: o texto continua na tela, só não é guardado
  }
};
const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/** Apaga todos os rascunhos do aparelho (ao sair da conta, num celular que outra pessoa pode usar). */
export function clearDrafts() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  } catch {}
}

/**
 * Texto longo que sobrevive a queda de internet, app fechado ou página recarregada (ADR 0037).
 * Guarda no aparelho a cada tecla e volta sozinho ao abrir; `clear()` depois de salvar no servidor.
 * O rascunho só aparece depois de a página carregar (o servidor não vê o aparelho), sem erro de hidratação.
 */
export function useDraft(key: string, initial: string) {
  const [typed, setTyped] = useState<string | null>(null);
  const draft = useSyncExternalStore(subscribe, () => read(key), () => null);
  const restored = typed === null && draft !== null && draft !== initial;

  return {
    value: typed ?? (restored ? draft : initial),
    restored,
    setValue(value: string) {
      setTyped(value);
      write(key, value === initial || value === "" ? null : value);
    },
    /** Descarta o rascunho e volta ao texto salvo. */
    discard() {
      write(key, null);
      setTyped(initial);
    },
    /** O texto foi salvo no servidor: o rascunho não serve mais. */
    clear: () => write(key, null),
  };
}
