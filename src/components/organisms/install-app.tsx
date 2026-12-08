"use client";

import { useSyncExternalStore } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/atoms/ui/button";
import { promptInstall, readInstallMode, subscribeInstall, type InstallMode } from "@/lib/install-prompt";

const hint: Partial<Record<InstallMode, string>> = {
  installed: "O Doulos já está instalado neste aparelho.",
  ios: "No iPhone ou iPad, abra no Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.",
  manual: "No menu do navegador (⋮), escolha “Instalar app” ou “Adicionar à tela inicial”.",
};

/**
 * "Baixar" o Doulos: instala o site como aplicativo, com ícone na tela inicial (PWA, ADR 0023).
 * `onlyWhenAvailable` mostra só o botão, quando o navegador oferece a instalação (usado no login).
 */
export function InstallApp({ onlyWhenAvailable = false }: { onlyWhenAvailable?: boolean }) {
  const mode = useSyncExternalStore(subscribeInstall, readInstallMode, () => "loading" as const);

  if (mode === "prompt") {
    return (
      <Button type="button" variant={onlyWhenAvailable ? "outline" : "default"} className="justify-self-start" onClick={() => promptInstall()}>
        <Download aria-hidden /> Instalar o Doulos
      </Button>
    );
  }
  if (onlyWhenAvailable || !hint[mode]) return null;
  return <p className="text-muted-foreground">{hint[mode]}</p>;
}
