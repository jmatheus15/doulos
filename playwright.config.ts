import { defineConfig, devices } from "@playwright/test";

/**
 * Testes de ponta a ponta (ADR 0032): um navegador de verdade usa o app como o grupo usa.
 * O globalSetup sobe o MongoDB em memória (porta 27999) e roda o seed; os roteiros mudam esses dados.
 * Na CI, sobe o build de produção; localmente, reaproveita o `npm run dev` se já estiver ligado.
 */
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  workers: 1, // um banco só para todos os roteiros
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:3000",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    ...devices["Pixel 7"], // o grupo usa no celular
  },
  webServer: {
    command: process.env.CI ? "npm run start" : "npm run dev",
    url: "http://localhost:3000/login",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
