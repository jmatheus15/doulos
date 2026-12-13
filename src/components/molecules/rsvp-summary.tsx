import type { RsvpSummary } from "@/types";

const names = (list: string[]) => list.join(", ");

/** Quem vai ao encontro (ADR 0052): os números numa linha e os nomes ao abrir. */
export function RsvpSummaryLine({ rsvp }: { rsvp: RsvpSummary }) {
  const { going, notGoing, pending } = rsvp;
  const text = [going.length ? `${going.length} ${going.length === 1 ? "vai" : "vão"}` : "Ninguém confirmou ainda", notGoing.length && `${notGoing.length} não ${notGoing.length === 1 ? "vai" : "vão"}`, pending.length && `${pending.length} sem resposta`]
    .filter(Boolean)
    .join(", ");
  return (
    <details className="text-sm">
      <summary className="cursor-pointer rounded-md text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring pointer-coarse:py-2.5">{text}</summary>
      <dl className="mt-2 grid gap-1 wrap-anywhere">
        {[
          ["Vão", going],
          ["Não vão", notGoing],
          ["Sem resposta", pending],
        ].map(([label, list]) =>
          list.length ? (
            <div key={label as string}>
              <dt className="inline font-medium">{label}: </dt>
              <dd className="inline">{names(list as string[])}</dd>
            </div>
          ) : null,
        )}
      </dl>
    </details>
  );
}
