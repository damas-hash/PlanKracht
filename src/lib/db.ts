import { PrismaClient } from "@prisma/client";
import { databaseDecision } from "@/lib/database-url";
import { SCHEMA_STATEMENTS } from "@/lib/schema-sql";

const decision = databaseDecision();
if (decision.runtimeBootstrap) {
  process.env.DATABASE_URL = decision.url;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: { db: { url: decision.url } },
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

let prepared: Promise<void> | null = null;

/** Creates the SQLite tables when the file lives in a fresh writable directory such as /tmp. */
export function prepareDatabase(): Promise<void> {
  if (!decision.runtimeBootstrap) return Promise.resolve();
  if (!prepared) {
    prepared = applySchema().catch((error: unknown) => {
      prepared = null;
      throw error;
    });
  }
  return prepared;
}

async function applySchema(): Promise<void> {
  for (const statement of SCHEMA_STATEMENTS) {
    await prisma.$executeRawUnsafe(statement);
  }
}
