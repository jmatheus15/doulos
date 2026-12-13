import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

/** Auditoria de UX e UI (ADR 0048): mesmas regras dos testes de ponta a ponta, outra pasta. `npm run ux:audit`. */
export default defineConfig({ ...base, testDir: "ux", reporter: "list", retries: 0 });
