import { History } from "lucide-react";
import { Button } from "@/components/atoms/ui/button";

/** Aviso de que o texto não salvo voltou (ADR 0037), com a opção de jogá-lo fora. */
export function DraftNotice({ onDiscard }: { onDiscard: () => void }) {
  return (
    <div role="status" className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm">
      <History className="size-4 shrink-0 text-primary" aria-hidden />
      <p className="flex-1">Recuperamos o texto que você não tinha salvado.</p>
      <Button type="button" variant="ghost" size="sm" onClick={onDiscard}>
        Descartar
      </Button>
    </div>
  );
}
