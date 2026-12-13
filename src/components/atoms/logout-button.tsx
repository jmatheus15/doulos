"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/atoms/ui/button";
import { clearDrafts } from "@/hooks/use-draft";

/** Sair: só o ícone no cabeçalho do computador; com texto em Minha conta, no celular (ADR 0024). */
export function LogoutButton({ withLabel = false, className }: { withLabel?: boolean; className?: string }) {
  return (
    <Button
      variant={withLabel ? "outline" : "ghost"}
      size={withLabel ? "lg" : "icon"}
      aria-label={withLabel ? undefined : "Sair"}
      title={withLabel ? undefined : "Sair"}
      className={className}
      onClick={() => {
        clearDrafts(); // celular emprestado: o próximo a entrar não vê o texto não salvo
        signOut({ callbackUrl: "/login" });
      }}
    >
      <LogOut aria-hidden />
      {withLabel && "Sair da conta"}
    </Button>
  );
}
