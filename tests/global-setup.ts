import { MongoMemoryServer } from "mongodb-memory-server";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    mongoUri: string;
  }
}

// Um único mongod para a suíte inteira; cada arquivo de teste usa seu próprio banco.
export default async function setup(project: TestProject) {
  const mongod = await MongoMemoryServer.create({ instance: { launchTimeout: 60_000 } });
  project.provide("mongoUri", mongod.getUri());
  return () => mongod.stop();
}
