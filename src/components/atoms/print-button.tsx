"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/atoms/ui/button";

/** Abre a impressão do navegador (que também salva em PDF). */
export function PrintButton({ children = "Imprimir" }: { children?: React.ReactNode }) {
  return (
    <Button type="button" variant="ghost" onClick={() => window.print()}>
      <Printer aria-hidden /> {children}
    </Button>
  );
}
