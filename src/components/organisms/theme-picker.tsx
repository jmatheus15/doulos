"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Monitor, Moon, Sun } from "lucide-react";
import { applyTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Theme; label: string; Icon: typeof Sun }[] = [
  { value: "system", label: "Automático", Icon: Monitor },
  { value: "light", label: "Claro", Icon: Sun },
  { value: "dark", label: "Escuro", Icon: Moon },
];

/** Claro, escuro ou igual ao aparelho (ADR 0036). Vale neste aparelho; troca na hora, sem recarregar. */
export function ThemePicker({ theme }: { theme: Theme }) {
  const [current, setCurrent] = useState(theme);
  const router = useRouter();

  const choose = (value: Theme) => {
    setCurrent(value);
    applyTheme(value);
    router.refresh(); // a cor da barra de status do celular vem do servidor
  };

  return (
    <div role="radiogroup" aria-label="Tema" className="grid grid-cols-3 gap-2">
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={current === value}
          onClick={() => choose(value)}
          className={cn(
            "grid justify-items-center gap-1.5 rounded-xl border p-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            current === value ? "border-primary bg-primary/10 text-foreground" : "bg-card text-muted-foreground hover:bg-muted",
          )}
        >
          <Icon className="size-5" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
