import "dotenv/config";
import { Pool } from "pg";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getPgliteInstance, isPgliteFallback } from "@/db";
import { runSeed } from "@/Infrastructure/seed/seed";

/**
 * Applies the project's SQL schema migrations in strict order against the live
 * database (e.g. Neon, Render, Supabase, or local Postgres).
 *
 * Why a custom runner instead of `drizzle-kit migrate`?
 * `drizzle-kit migrate` only applies migrations registered in
 * `drizzle/meta/_journal.json`. Our catalog/base-info migration
 * (`0002_catalog_commission_images.sql`) is authored as raw SQL and is the
 * single source of truth for the current schema, so we apply the files
 * directly in order. This runner is idempotent-friendly: it targets fresh
 * databases; re-running on an already-migrated DB will error on existing
 * objects (expected) — just don't run it twice on the same DB.
 *
 * Data seeding (tenant, roles, permissions, suncandel catalog) is handled
 * separately by `npm run db:seed`, which supersedes the legacy
 * `drizzle/0001_seed.sql` — that file is intentionally NOT applied here.
 */
const SCHEMA_FILES = [
  "0000_initial.sql",
  "0001_ai_phase4.sql",
  "0002_catalog_commission_images.sql",
];

const MIGRATIONS_DIR = join(process.cwd(), "drizzle");

async function runMigrations() {
  const url = process.env.DATABASE_URL;
  const isEmbedded = isPgliteFallback();

  if (isEmbedded) {
    console.log("DATABASE_URL is not set — using the embedded PGlite dev database (.pglite-data).");
  }

  // Hosted PostgreSQL providers require TLS; a plain local dev DB does not.
  const needsSsl =
    !isEmbedded && /neon\.tech|sslmode=require|sslmode=verify|render\.com|supabase\.co|pooler/i.test(url ?? "");

  const pool = isEmbedded ? null : new Pool({ connectionString: url, ssl: needsSsl ? { rejectUnauthorized: true } : undefined });
  // Shared instance: the same PGlite connection also backs `db` (used by seed).
  const pglite = isEmbedded ? getPgliteInstance() : null;

  console.log(`Connecting to database… (mode=${isEmbedded ? "embedded-pglite" : "postgres"}, ssl=${needsSsl ? "on" : "off"})`);
  try {
    for (const file of SCHEMA_FILES) {
      const sql = readFileSync(join(MIGRATIONS_DIR, file), "utf8");
      // Drizzle appends "--> statement-breakpoint" at the end of each statement
      // line; our hand-written migrations put it on its own line. Matching the
      // marker inline handles both. Splitting (instead of one multi-statement
      // string) is PgBouncer-safe on Neon's pooled endpoint. Comment-only lines
      // inside a chunk are stripped; non-empty remainders run individually.
      const statements = sql
        .split(/-->[ \t]*statement-breakpoint/)
        .map((chunk) =>
          chunk
            .split("\n")
            .filter((line) => !line.trim().startsWith("--"))
            .join("\n")
            .trim(),
        )
        .filter((s) => s.length > 0);

      process.stdout.write(`▶ applying ${file} (${statements.length} statements) … `);
      let applied = 0;
      let skipped = 0;
      for (const stmt of statements) {
        try {
          if (pglite) {
            await pglite.exec(stmt);
          } else {
            await pool!.query(stmt);
          }
          applied += 1;
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          if (/already exists|duplicate key|duplicate_object|duplicate_table|duplicate_column/i.test(message)) {
            skipped += 1;
            continue;
          }
          throw err;
        }
      }
      console.log(`ok (applied=${applied}, skipped=${skipped})`);
    }
    console.log("✓ All schema migrations applied successfully.");

    console.log("▶ Seeding demo data (tenant, roles, base-info, suncandel catalog) …");
    await runSeed();
    console.log("✓ Seed completed.");
  } catch (err) {
    console.error("\n✗ Migration failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  } finally {
    await pglite?.close();
    await pool?.end();
  }
}

runMigrations();
