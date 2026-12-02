import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolvePostgresUrl(): string {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.DATABASE_URL_POOLED,
    process.env.POSTGRES_URL,
  ];
  for (const url of candidates) {
    if (url && (url.startsWith("postgres://") || url.startsWith("postgresql://"))) {
      return url;
    }
  }
  return (
    process.env.DATABASE_URL ??
    "postgresql://postgres:password@localhost:5432/parkeaze?schema=public"
  );
}

function createPrismaClient() {
  const connectionString = resolvePostgresUrl();
  let schema = "public";
  try {
    schema = new URL(connectionString).searchParams.get("schema") || "public";
  } catch {
    schema = "public";
  }
  const isCloudDb =
    connectionString.includes("supabase.com") ||
    connectionString.includes("supabase.co") ||
    connectionString.includes("prisma.io") ||
    connectionString.includes("neon.tech") ||
    connectionString.includes("sslmode=");
  const pool = new Pool({
    connectionString,
    ...(isCloudDb ? { ssl: { rejectUnauthorized: false } } : {}),
  });
  const adapter = new PrismaPg(pool, { schema });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
