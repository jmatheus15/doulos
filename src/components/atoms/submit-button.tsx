"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/atoms/ui/button";

type Props = React.ComponentProps<typeof Button> & { pending?: boolean; pendingText?: string; confirmText?: string };

/** Botão que mostra o envio em andamento e, se pedido, confirma antes (ações destrutivas). */
export function SubmitButton({ children, pending = false, pendingText, confirmText, disabled, onClick, ...props }: Props) {
  return (
    <Button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending}
      onClick={(e) => {
        if (confirmText && !window.confirm(confirmText)) return e.preventDefault();
        onClick?.(e);
      }}
      {...props}
    >
      {pending && <Loader2 className="animate-spin" aria-hidden />}
      {pending && pendingText ? pendingText : children}
    </Button>
  );
}
