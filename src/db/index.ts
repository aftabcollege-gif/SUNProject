import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import * as schema from "./schema";
import { AppError } from "@/Shared/errors";

const PGLITE_DIR = resolve(process.cwd(), ".pglite-data/sun");

export type AppDB = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __sunDbPool?: Pool;
  __sunPglite?: PGlite;
  __sunDb?: AppDB;
};

function isServerlessRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.FLY_APP_NAME);
}

/** True when no external Postgres is configured (embedded local fallback). */
export function isPgliteFallback(): boolean {
  return !process.env.DATABASE_URL && !isServerlessRuntime();
}

/**
 * Single shared PGlite instance for the current process. The CLI migration
 * runner uses this too, so migrations + seed + app code never open two
 * conflicting connections to the same data directory.
 */
export function getPgliteInstance(): PGlite {
  if (!globalForDb.__sunPglite) {
    mkdirSync(dirname(PGLITE_DIR), { recursive: true });
    globalForDb.__sunPglite = new PGlite(PGLITE_DIR);
  }
  return globalForDb.__sunPglite;
}

/**
 * Lazily create the Drizzle client.
 *
 * Local/dev: if DATABASE_URL is missing, fall back to embedded PGlite.
 * Vercel / serverless: never start PGlite (it hangs on a read-only FS and
 * has no persisted seed). Fail fast with a clear error instead of spinning.
 */
function createClient(): AppDB {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    if (isServerlessRuntime() || process.env.NODE_ENV === "production") {
      throw new AppError(
        "دیتابیس روی سرور تنظیم نشده است. متغیر DATABASE_URL را در Vercel اضافه کنید و seed را اجرا کنید.",
        503,
        "DATABASE_NOT_CONFIGURED",
      );
    }
    return drizzlePglite(getPgliteInstance(), { schema }) as unknown as AppDB;
  }
  if (!globalForDb.__sunDbPool) {
    globalForDb.__sunDbPool = new Pool({
      connectionString: databaseUrl,
      max: isServerlessRuntime() ? 1 : 10,
      connectionTimeoutMillis: 8_000,
      idleTimeoutMillis: 10_000,
      allowExitOnIdle: true,
    });
  }
  return drizzle(globalForDb.__sunDbPool, { schema });
}

function resolveDb(): AppDB {
  if (globalForDb.__sunDb) return globalForDb.__sunDb;
  const instance = createClient();
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__sunDb = instance;
  }
  return instance;
}

// The DB client is accessed through a proxy so initialization is deferred to
// first use. Only the top-level methods (select/insert/update/delete/transaction
// /query) pass through the trap; their returned builders operate normally.
export const db = new Proxy({} as AppDB, {
  get(_target, property) {
    const instance = resolveDb();
    const value = Reflect.get(instance, property, instance);
    return typeof value === "function" ? (value as (...args: unknown[]) => unknown).bind(instance) : value;
  },
}) as AppDB;
