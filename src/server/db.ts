import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalDb = globalThis as typeof globalThis & {
  wardrobeDb?: PrismaClient;
};

export function db() {
  if (!process.env.DATABASE_URL)
    throw new Error("DATABASE_URL no está configurada.");
  globalDb.wardrobeDb ??= new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL,
      connectionTimeoutMillis: 5000,
    }),
  });
  return globalDb.wardrobeDb;
}
