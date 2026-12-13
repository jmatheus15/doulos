import { cn } from "@/lib/utils";

// Só cores dos tokens (ADR 0013): fundo suave + tinta escura, todas com contraste AA
const COLORS = ["bg-secondary text-primary", "bg-flame-soft text-flame-ink", "bg-leaf-soft text-leaf", "bg-muted text-foreground"];

const initials = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts.at(-1)![0] : "")).toUpperCase();
};

/** Iniciais coloridas no lugar da foto (o app não guarda fotos). A cor sai do nome: a mesma pessoa tem sempre a mesma cor. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const color = COLORS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % COLORS.length];
  return (
    <span aria-hidden className={cn("flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold", color, className)}>
      {initials(name)}
    </span>
  );
}
