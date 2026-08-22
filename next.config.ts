import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite (embedded Postgres) is only used as a zero-setup local/dev fallback
  // when DATABASE_URL is absent; keep it out of the server bundle.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
};

export default nextConfig;
