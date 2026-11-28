/** Regras de arquitetura verificadas automaticamente (ADR 0007): Atomic Design e camadas. */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..", "src");
const LEVELS = ["atoms", "molecules", "organisms", "templates"] as const;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) ? [path] : [];
  });
}

const imports = (path: string) => [...readFileSync(path, "utf8").matchAll(/from\s+"(@\/[^"]+)"/g)].map((m) => m[1]);

describe("Atomic Design", () => {
  it("nenhum componente importa de um nível acima do seu", () => {
    const violations: string[] = [];
    LEVELS.forEach((level, rank) => {
      for (const file of files(join(SRC, "components", level))) {
        for (const imp of imports(file)) {
          const target = LEVELS.findIndex((l) => imp.startsWith(`@/components/${l}/`));
          if (target > rank) violations.push(`${relative(SRC, file)} → ${imp}`);
        }
      }
    });
    expect(violations).toEqual([]);
  });

  it("componentes só ficam dentro de um nível (nada solto em src/components)", () => {
    const loose = readdirSync(join(SRC, "components")).filter((n) => !LEVELS.includes(n as (typeof LEVELS)[number]));
    expect(loose).toEqual([]);
  });
});

describe("camadas do backend", () => {
  it("services não conhecem HTTP nem React", () => {
    for (const file of files(join(SRC, "lib", "services"))) {
      for (const imp of imports(file)) expect(imp, relative(SRC, file)).not.toMatch(/^@\/(components|app|lib\/api|hooks)/);
    }
  });

  it("toda rota da API usa o handler comum (auth + erros num lugar só)", () => {
    for (const file of files(join(SRC, "app", "api")).filter((f) => !f.includes("[...nextauth]"))) {
      expect(imports(file), relative(SRC, file)).toContain("@/lib/api/handler");
    }
  });
});
