/** Título de seção (h1 da página ou h2 de bloco) com uma linha de apoio opcional. */
export function SectionHeader({
  id,
  title,
  description,
  level = 2,
}: {
  id?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  level?: 1 | 2;
}) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div>
      <Heading id={id} className={level === 1 ? "text-2xl font-bold tracking-tight" : "text-xl font-bold tracking-tight"}>
        {title}
      </Heading>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </div>
  );
}

/** Seção com título ligado por aria-labelledby. */
export function Section({ id, title, description, children }: { id: string; title: React.ReactNode; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="grid gap-4" aria-labelledby={id}>
      <SectionHeader id={id} title={title} description={description} />
      {children}
    </section>
  );
}
