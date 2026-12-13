"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ALargeSmall, Monitor, Moon, Sun, Type } from "lucide-react";
import { ChoiceGroup, type Choice } from "@/components/molecules/choice-group";
import { applyTextSize, applyTheme, type TextSize, type Theme } from "@/lib/theme";

const THEMES: Choice<Theme>[] = [
  { value: "system", label: "Automático", Icon: Monitor },
  { value: "light", label: "Claro", Icon: Sun },
  { value: "dark", label: "Escuro", Icon: Moon },
];

const SIZES: Choice<TextSize>[] = [
  { value: "normal", label: "Normal", Icon: Type },
  { value: "large", label: "Grande", Icon: ALargeSmall },
];

/** Claro, escuro ou igual ao aparelho (ADR 0036). Vale neste aparelho; troca na hora, sem recarregar. */
export function ThemePicker({ theme }: { theme: Theme }) {
  const [current, setCurrent] = useState(theme);
  const router = useRouter();
  return (
    <ChoiceGroup
      label="Tema"
      options={THEMES}
      value={current}
      onChange={(value) => {
        setCurrent(value);
        applyTheme(value);
        router.refresh(); // a cor da barra de status do celular vem do servidor
      }}
    />
  );
}

/** Letra normal ou maior (ADR 0039). Vale neste aparelho; troca na hora. */
export function TextSizePicker({ size }: { size: TextSize }) {
  const [current, setCurrent] = useState(size);
  return (
    <ChoiceGroup
      label="Tamanho da letra"
      options={SIZES}
      value={current}
      onChange={(value) => {
        setCurrent(value);
        applyTextSize(value);
      }}
    />
  );
}
