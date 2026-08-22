#!/usr/bin/env bash
# Provision Neon + Vercel + migrate/seed + login smoke test.
# Required env: NEON_API_KEY, VERCEL_TOKEN
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

: "${NEON_API_KEY:?set NEON_API_KEY}"
: "${VERCEL_TOKEN:?set VERCEL_TOKEN}"

need() { command -v "$1" >/dev/null || { echo "missing $1"; exit 1; }; }
need curl
need node
need npm
need python3

echo "==> Neon: list or create project"
PROJECTS_JSON="$(curl -fsS -H "Authorization: Bearer $NEON_API_KEY" -H "Accept: application/json" \
  https://console.neon.tech/api/v2/projects)"

PROJECT_ID="$(python3 - <<'PY' "$PROJECTS_JSON"
import json,sys
data=json.loads(sys.argv[1])
projects=data.get("projects") or []
for p in projects:
    if p.get("name") in ("sunproject","SUN","sun"):
        print(p["id"]); break
else:
    if projects:
        print(projects[0]["id"])
PY
)"

if [ -z "${PROJECT_ID}" ]; then
  echo "==> Creating Neon project sunproject"
  CREATED="$(curl -fsS -X POST https://console.neon.tech/api/v2/projects \
    -H "Authorization: Bearer $NEON_API_KEY" -H "Content-Type: application/json" \
    -d '{"project":{"name":"sunproject","region_id":"aws-eu-central-1","pg_version":16}}')"
  PROJECT_ID="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["project"]["id"])' <<<"$CREATED")"
  CONN="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["connection_uris"][0]["connection_uri"])' <<<"$CREATED")"
else
  echo "==> Using existing Neon project $PROJECT_ID"
  CONN_JSON="$(curl -fsS -H "Authorization: Bearer $NEON_API_KEY" \
    "https://console.neon.tech/api/v2/projects/${PROJECT_ID}/connection_uri?database_name=neondb&role_name=neondb_owner")"
  CONN="$(python3 -c 'import json,sys; print(json.load(sys.stdin)["uri"])' <<<"$CONN_JSON")"
fi

if [[ "$CONN" != *"sslmode="* ]]; then
  CONN="${CONN}${CONN%%*\?*}"; CONN="${CONN}$([ "${CONN}" != "${CONN#*\?}" ] && echo '&' || echo '?')sslmode=require"
fi
export DATABASE_URL="$CONN"
echo "DATABASE_URL host=$(python3 - <<'PY' "$DATABASE_URL"
from urllib.parse import urlparse
import sys
print(urlparse(sys.argv[1]).hostname)
PY
)"

echo "==> npm ci + migrate + seed"
npm ci
npm run db:migrate
npm run db:seed

echo "==> Sync env to Vercel + hint redeploy"
node scripts/sync-vercel-env.mjs

echo "==> Login smoke test"
for BASE in https://sunproject-alpha.vercel.app https://sunproject.vercel.app; do
  echo "--- $BASE ---"
  curl -sS -o /tmp/sun-login.json -w "HTTP %{http_code} time=%{time_total}\n" \
    -X POST "$BASE/api/v1/auth/login" \
    -H "Content-Type: application/json" \
    --max-time 25 \
    -d '{"phone":"09120000000","password":"Admin@1403"}' || true
  python3 - <<'PY'
import json
try:
    b=json.load(open("/tmp/sun-login.json"))
    print({k:b.get(k) for k in ("success","error")})
    data=b.get("data") or {}
    print("hasAccessToken", bool(data.get("accessToken")))
except Exception as e:
    print("body", open("/tmp/sun-login.json").read()[:400], e)
PY
done

echo "Done."
