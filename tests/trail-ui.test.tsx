/** Trilha na tela do líder (ADR 0028). */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TrailProgress } from "@/components/organisms/trail-progress";

describe("progresso da trilha para o líder", () => {
  it("mostra a etapa atual, o progresso e a resposta como texto (XSS)", () => {
    const html = renderToStaticMarkup(
      <TrailProgress
        trail={{
          done: 3,
          total: 12,
          current: "Oração",
          answers: [{ slug: "quem-e-jesus", title: "Quem é Jesus", stage: "Fundamentos", answer: "<img src=x onerror=alert(1)>", completedAt: new Date().toISOString() }],
        }}
      />,
    );
    expect(html).toContain("na etapa Oração");
    expect(html).toContain("width:25%");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });

  it("trilha concluída e trilha vazia", () => {
    expect(renderToStaticMarkup(<TrailProgress trail={{ done: 12, total: 12, current: null, answers: [] }} />)).toContain("trilha concluída");
    expect(renderToStaticMarkup(<TrailProgress trail={{ done: 0, total: 12, current: "Fundamentos", answers: [] }} />)).toContain("Ainda não concluiu nenhuma lição.");
  });
});
