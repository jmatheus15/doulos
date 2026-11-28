// Banco MongoDB em memória para desenvolvimento (ADR 0015). O .env.local aponta para esta porta.
import { MongoMemoryServer } from "mongodb-memory-server";

const server = await MongoMemoryServer.create({ instance: { port: 27999, launchTimeout: 60_000 } });
console.log(`MongoDB local pronto em ${server.getUri()} (Ctrl+C para parar; os dados somem)`);
process.on("SIGINT", async () => {
  await server.stop();
  process.exit(0);
});
setInterval(() => {}, 1 << 30);
