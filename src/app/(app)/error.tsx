"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/atoms/ui/button";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Mensagem genérica: detalhes técnicos não vão para o usuário.
  return (
    <div role="alert" className="grid justify-items-center gap-3 rounded-xl border bg-card p-8 text-center">
      <AlertTriangle className="size-8 text-destructive" aria-hidden />
      <h2 className="font-semibold">Algo deu errado</h2>
      <p className="text-sm text-muted-foreground">Não conseguimos carregar esta página. Tente de novo.</p>
      <Button onClick={reset}>Tentar novamente</Button>
    </div>
  );
}
