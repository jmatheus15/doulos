import { Label } from "@/components/atoms/ui/label";

/** Rótulo + campo + dica opcional, sempre com o mesmo espaçamento e ligação por id. */
export function Field({ id, label, hint, children }: { id: string; label: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
