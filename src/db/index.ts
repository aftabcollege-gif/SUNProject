import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type AppDB = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __sunDbPool?: Pool;
  __sunDb?: AppDB;
};

/**
 * Lazily create the Drizzle client.
 *
 * We deliberately avoid connecting (and avoid throwing) at module-import time
 * so that `next build`, CI pipelines, and server-side page-data collection do
 * not require DATABASE_URL. The first real query triggers the connection and,
 * if the variable is missing, surfaces a clear runtime error.
 */
function createClient(): AppDB {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }
  if (!globalForDb.__sunDbPool) {
    globalForDb.__sunDbPool = new Pool({ connectionString: databaseUrl });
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
