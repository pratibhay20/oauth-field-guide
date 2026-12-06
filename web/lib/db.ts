import "server-only";
import net from "node:net";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { parseEnv } from "@neon/env";
import neonConfig from "@/neon";

/**
 * Neon Postgres over node-postgres, as Neon recommends on Vercel: a pooled
 * connection string (DATABASE_URL, the -pooler host) and a module-level Pool
 * that Vercel Fluid compute reuses across requests. `attachDatabasePool` lets
 * Vercel close idle clients before a function instance suspends.
 *
 * Returns null when no DATABASE_URL is configured, so local dev can fall back
 * to file storage.
 */
const g = globalThis as unknown as { __ofgPool?: Pool | null };

// Node tries each DNS address for only 250 ms by default; on slower networks every
// attempt to Neon's endpoint times out (AggregateError ETIMEDOUT). Allow 3 s.
net.setDefaultAutoSelectFamilyAttemptTimeout(3000);

/** pg treats sslmode=require as verify-full today and warns about it; say verify-full explicitly. */
export function pgUrl(url: string) {
  return url.replace(/([?&]sslmode=)(require|prefer|verify-ca)\b/, "$1verify-full");
}

export function getPool(): Pool | null {
  if (g.__ofgPool !== undefined) return g.__ofgPool;
  if (!process.env.DATABASE_URL) return (g.__ofgPool = null);
  const { postgres } = parseEnv(neonConfig, ["DATABASE_URL"]);
  const pool = new Pool({ connectionString: pgUrl(postgres.databaseUrl), max: 5, idleTimeoutMillis: 10_000 });
  pool.on("error", (e) => console.error("[db] idle client error", e));
  attachDatabasePool(pool);
  return (g.__ofgPool = pool);
}
