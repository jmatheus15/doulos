"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useToast, type Toast } from "@/store/toast";

/** Onde os avisos aparecem: acima da barra de abas no celular, no rodapé no computador (ADR 0038). */
export function Toaster() {
  const toast = useToast((s) => s.toast);
  const dismiss = useToast((s) => s.dismiss);

  // Fechou ou trocou de site com um "apagar" pendente: confirma antes de sair (o DELETE vai com keepalive)
  useEffect(() => {
    window.addEventListener("pagehide", dismiss);
    return () => window.removeEventListener("pagehide", dismiss);
  }, [dismiss]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] z-30 flex justify-center px-4 print:hidden md:bottom-6"
    >
      {toast && <ToastCard key={toast.id} toast={toast} />}
    </div>
  );
}

function ToastCard({ toast }: { toast: Toast }) {
  const dismiss = useToast((s) => s.dismiss);
  const undo = useToast((s) => s.undo);
  const [paused, setPaused] = useState(false);
  const undoButton = useRef<HTMLButtonElement>(null);

  // O botão de apagar sumiu junto com o item: o foco vai para o "Desfazer" (quem usa teclado não se perde)
  useEffect(() => undoButton.current?.focus({ preventScroll: true }), []);

  // Some sozinho, mas espera enquanto a pessoa está com o dedo, o mouse ou o foco nele
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(dismiss, toast.undo ? 6000 : 4000);
    return () => clearTimeout(timer);
  }, [paused, dismiss, toast.undo]);

  return (
    <div
      className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-xl bg-foreground py-2 pr-2 pl-4 text-sm text-background shadow-lg motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <p className="flex-1 py-1.5">{toast.message}</p>
      {toast.undo && (
        <button
          ref={undoButton}
          type="button"
          onClick={undo}
          className="rounded-lg px-3 py-1.5 font-semibold underline underline-offset-4 hover:bg-background/15 focus-visible:outline-2 focus-visible:outline-background"
        >
          Desfazer
        </button>
      )}
      <button
        type="button"
        onClick={dismiss}
        aria-label="Fechar aviso"
        className="rounded-lg p-1.5 hover:bg-background/15 focus-visible:outline-2 focus-visible:outline-background"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
