"use client";

import { useState } from "react";
import type { GroupTrend } from "@/types";

const pct = (v: number) => `${Math.round(v * 100)}%`;
const short = (key: string) => `${key.slice(8, 10)}/${key.slice(5, 7)}`;

/**
 * Tendência de 12 semanas (ADR 0047): constância em linha e presença nos encontros em pontos (encontros são
 * eventos, não um contínuo). Um eixo só, de 0 a 100%. Os textos ficam fora do SVG, para não encolher no celular.
 * Passar o dedo ou o mouse mostra a semana; a tabela dá os mesmos números para leitor de tela e teclado.
 * Cores --chart-1 e --chart-2 conferidas com o validador de daltonismo e contraste.
 */
export function TrendChart({ trend }: { trend: GroupTrend }) {
  const [hover, setHover] = useState<number | null>(null);
  const weeks = trend.weeks;
  const n = weeks.length;
  const x = (i: number) => (n > 1 ? (i / (n - 1)) * 100 : 50);
  const y = (v: number) => (1 - v) * 100;
  const line = weeks
    .map(
      (w, i) =>
        `${i ? "L" : "M"}${x(i).toFixed(2)},${y(w.constancy).toFixed(2)}`,
    )
    .join(" ");
  const h = hover === null ? null : weeks[hover];
  const last = weeks.at(-1);

  return (
    <div className="grid gap-3">
      <div
        className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground"
        aria-hidden
      >
        <span className="flex items-center gap-2">
          <span className="h-0.5 w-5 rounded-full bg-chart-1" /> Constância no
          devocional
        </span>
        <span className="flex items-center gap-2">
          <span className="size-2.5 rounded-full bg-chart-2" /> Presença nos
          encontros
        </span>
      </div>

      <div
        className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1"
        role="img"
        aria-label={
          last
            ? `Constância nesta semana: ${pct(last.constancy)}. Os números de cada semana estão na tabela abaixo.`
            : "Sem dados"
        }
      >
        <div
          className="flex h-40 flex-col justify-between text-right text-xs leading-none text-muted-foreground tabular-nums"
          aria-hidden
        >
          <span className="-translate-y-1/2">100%</span>
          <span>50%</span>
          <span className="translate-y-1/2">0%</span>
        </div>

        {/* overflow-x-clip: as áreas de toque das pontas não alargam a página; a dica ainda sai por cima */}
        <div
          className="relative h-40 overflow-x-clip"
          onPointerLeave={() => setHover(null)}
        >
          <div className="absolute inset-x-2 inset-y-0">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
              aria-hidden
            >
              {[0, 50, 100].map((v) => (
                <line
                  key={v}
                  x1={0}
                  x2={100}
                  y1={v}
                  y2={v}
                  className="stroke-border"
                  strokeWidth={1}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {h && (
                <line
                  x1={x(hover!)}
                  x2={x(hover!)}
                  y1={0}
                  y2={100}
                  className="stroke-muted-foreground"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              <path
                d={line}
                fill="none"
                className="stroke-chart-1"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {weeks.map((w, i) => (
              <span key={w.start} aria-hidden>
                {w.attendance !== null && (
                  <Dot
                    left={x(i)}
                    top={y(w.attendance)}
                    className="bg-chart-2"
                  />
                )}
                {(i === n - 1 || i === hover) && (
                  <Dot
                    left={x(i)}
                    top={y(w.constancy)}
                    className="bg-chart-1"
                  />
                )}
                {/* Área de toque maior que a marca: a coluna inteira da semana */}
                <span
                  className="absolute inset-y-0 -translate-x-1/2"
                  style={{
                    left: `${x(i)}%`,
                    width: `${100 / Math.max(n - 1, 1)}%`,
                  }}
                  onPointerEnter={() => setHover(i)}
                  onPointerDown={() => setHover(i)}
                />
              </span>
            ))}

            {h && (
              <div
                className="pointer-events-none absolute -top-2 z-10 w-max -translate-y-full rounded-lg border bg-popover px-3 py-2 text-xs shadow-md"
                style={
                  hover! > n / 2
                    ? { right: `${100 - x(hover!)}%` }
                    : { left: `${x(hover!)}%` }
                }
              >
                <p className="font-semibold">
                  {short(h.start)} a {short(h.end)}
                </p>
                <p>Constância: {pct(h.constancy)}</p>
                <p>
                  Presença:{" "}
                  {h.attendance === null ? "sem encontro" : pct(h.attendance)}
                </p>
              </div>
            )}
          </div>
        </div>

        <span aria-hidden />
        <div
          className="flex justify-between text-xs text-muted-foreground"
          aria-hidden
        >
          <span>{weeks[0] && short(weeks[0].start)}</span>
          <span>esta semana</span>
        </div>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground underline-offset-4 hover:underline">
          Ver os números em tabela
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <caption className="sr-only">
              Constância e presença por semana
            </caption>
            <thead>
              <tr className="border-b text-muted-foreground">
                <th scope="col" className="py-1 pr-3 font-medium">
                  Semana
                </th>
                <th scope="col" className="py-1 pr-3 font-medium">
                  Constância
                </th>
                <th scope="col" className="py-1 font-medium">
                  Presença
                </th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.start} className="border-b last:border-0">
                  <th scope="row" className="py-1 pr-3 font-normal">
                    {short(w.start)} a {short(w.end)}
                  </th>
                  <td className="py-1 pr-3">{pct(w.constancy)}</td>
                  <td className="py-1">
                    {w.attendance === null ? "sem encontro" : pct(w.attendance)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function Dot({
  left,
  top,
  className,
}: {
  left: number;
  top: number;
  className: string;
}) {
  return (
    <span
      className={`pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card ${className}`}
      style={{ left: `${left}%`, top: `${top}%` }}
    />
  );
}
