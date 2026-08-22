import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { sql } from "drizzle-orm";
import { db } from "@/db";

// Integration test: requires a live database. Skip automatically when no
// DATABASE_URL is configured (e.g. CI runners) so the suite stays green.
const skipDb = !process.env.DATABASE_URL;

test("database connectivity check", { skip: skipDb ? "no DATABASE_URL configured" : false }, async () => {
  const result = await db.execute(sql`select 1 as ok`);
  assert.ok(result);
});
