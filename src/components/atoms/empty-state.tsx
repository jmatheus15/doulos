/** Lista vazia: diz o que vai aparecer ali ou o que fazer. */
export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground">{children}</p>;
}
