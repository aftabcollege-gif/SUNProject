import "dotenv/config";
import { Pool } from "pg";

/**
 * Destructive reset: drops and recreates the `public` schema. Use only to get a
 * clean slate before re-running migrations (e.g. after a partially-applied run).
 * All app tables/types live in `public`, so this fully resets the schema.
 *
 * Usage: DATABASE_URL=... npm run db:reset
 */
async function resetSchema() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("✗ DATABASE_URL is not set.");
    process.exit(1);
  }

  const needsSsl = /neon\.tech|sslmode=require|sslmode=verify|render\.com|supabase\.co|pooler/i.test(
    url,
  );
  const pool = new Pool({
    connectionString: url,
    ssl: needsSsl ? { rejectUnauthorized: true } : undefined,
  });

  try {
    console.log("⚠ Dropping public schema (CASCADE)…");
    await pool.query("DROP SCHEMA IF EXISTS public CASCADE;");
    await pool.query("CREATE SCHEMA public;");
    await pool.query("GRANT ALL ON SCHEMA public TO public;");
    const r = await pool.query(
      "SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'",
    );
    console.log(`✓ Schema reset complete. Tables in public: ${r.rows[0].n}`);
  } catch (err) {
    console.error("✗ Reset failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

resetSchema();
