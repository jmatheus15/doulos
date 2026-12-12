import { execFileSync } from "node:child_process";
import { connect } from "node:net";
import { MongoMemoryServer } from "mongodb-memory-server";

const PORT = 27999; // a mesma do .env.local (ADR 0015)

const portInUse = () =>
  new Promise<boolean>((ok) => {
    const s = connect(PORT, "127.0.0.1", () => (s.end(), ok(true))).on("error", () => ok(false));
  });

/** Sobe o banco em memória (se `npm run db:local` não estiver ligado) e recria os dados de demonstração. */
export default async function globalSetup() {
  const server = (await portInUse()) ? null : await MongoMemoryServer.create({ instance: { port: PORT, launchTimeout: 60_000 } });
  execFileSync(process.execPath, ["--env-file=.env.local", "scripts/seed.mjs"], { stdio: "inherit" });
  return async () => {
    await server?.stop();
  };
}
