"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/atoms/ui/button";
import { api } from "@/lib/api/client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Avisa o monitoramento (ADR 0035). Se o aviso falhar, a tela continua igual.
  useEffect(() => {
    api("POST", "/api/errors", { message: (error.message || error.name || "Erro").slice(0, 500), path: window.location.pathname.slice(0, 200), digest: error.digest }).catch(() => {});
  }, [error]);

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
