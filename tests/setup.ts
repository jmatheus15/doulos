import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, inject } from "vitest";
import { connectDB } from "@/lib/db";

beforeAll(async () => {
  const url = new URL(inject("mongoUri"));
  url.pathname = `/t-${randomUUID()}`;
  process.env.MONGODB_URI = url.toString();
  process.env.NEXTAUTH_SECRET = "test-secret";
  await connectDB();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
});

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
