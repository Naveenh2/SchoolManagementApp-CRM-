import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@prisma/client";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) throw new Error("Neither DIRECT_URL nor DATABASE_URL is set in the environment");

const adapter = new PrismaPg({
  connectionString,
});

const globalForPrisma = globalThis as unknown as { __prisma?: PrismaClient };

function createPrismaClient() {
  return new PrismaClient({ adapter });
}

/**
 * In development, do not reuse a global PrismaClient. After `npx prisma generate`, an old
 * cached instance would still run the previous query engine (missing models/fields). In
 * production we keep a singleton to avoid exhausting connections.
 *
 * If models still look wrong after generate: restart `next dev` and delete `.next`.
 */
const prisma: PrismaClient =
  process.env.NODE_ENV === "production"
    ? (globalForPrisma.__prisma ??= createPrismaClient())
    : createPrismaClient();

export { prisma };
