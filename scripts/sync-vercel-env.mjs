/**
 * Copies DATABASE_URL (and JWT secrets if missing) onto every Vercel project
 * in the token's scope. Safe to re-run. Never prints secret values.
 */
const token = process.env.VERCEL_TOKEN;
const databaseUrl = process.env.DATABASE_URL;

if (!token) {
  console.log("VERCEL_TOKEN not set — skip Vercel env sync.");
  process.exit(0);
}
if (!databaseUrl) {
  console.error("DATABASE_URL missing; cannot sync to Vercel.");
  process.exit(1);
}

async function api(path, init = {}) {
  const res = await fetch(`https://api.vercel.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`Vercel ${res.status} ${path}: ${body?.error?.message ?? res.statusText}`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

function randomSecret() {
  return [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function upsertEnv(projectId, teamQuery, key, value, targets) {
  const existing = await api(`/v9/projects/${projectId}/env${teamQuery}`);
  const rows = (existing.envs ?? existing ?? []).filter?.((e) => e.key === key) ?? [];
  const list = Array.isArray(existing.envs) ? existing.envs.filter((e) => e.key === key) : rows;

  for (const row of list) {
    await api(`/v9/projects/${projectId}/env/${row.id}${teamQuery}`, { method: "DELETE" });
  }

  await api(`/v10/projects/${projectId}/env${teamQuery}`, {
    method: "POST",
    body: JSON.stringify({
      key,
      value,
      type: "encrypted",
      target: targets,
    }),
  });
}

async function main() {
  const user = await api("/v2/user");
  console.log(`Vercel user: ${user.user?.username ?? user.user?.id ?? "ok"}`);

  const teams = await api("/v2/teams").catch(() => ({ teams: [] }));
  const teamList = teams.teams ?? [];
  const scopes = [{ id: null, query: "" }, ...teamList.map((t) => ({ id: t.id, query: `?teamId=${t.id}` }))];

  const wanted = ["sunproject", "sun-project", "sunproject-alpha"];
  let synced = 0;

  for (const scope of scopes) {
    const projects = await api(`/v9/projects${scope.query ? scope.query : ""}`).catch(() => null);
    const list = projects?.projects ?? [];
    for (const project of list) {
      const name = (project.name ?? "").toLowerCase();
      if (!wanted.some((w) => name.includes(w) || w.includes(name))) continue;

      console.log(`Syncing env → ${project.name} (${project.id})`);
      const targets = ["production", "preview", "development"];
      await upsertEnv(project.id, scope.query, "DATABASE_URL", databaseUrl, targets);

      const extras = ["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET", "PAYMENT_CALLBACK_SECRET"];
      const envList = await api(`/v9/projects/${project.id}/env${scope.query}`);
      const keys = new Set((envList.envs ?? []).map((e) => e.key));
      for (const key of extras) {
        if (!keys.has(key)) {
          await upsertEnv(project.id, scope.query, key, randomSecret(), targets);
          console.log(`  created ${key}`);
        }
      }

      await api(`/v13/deployments${scope.query}`, {
        method: "POST",
        body: JSON.stringify({
          name: project.name,
          project: project.id,
          target: "production",
          gitSource: {
            type: "github",
            repoId: project.link?.repoId,
            ref: project.link?.productionBranch ?? "main",
          },
        }),
      }).catch((err) => {
        console.log(`  redeploy skipped: ${err.message}`);
      });

      synced += 1;
    }
  }

  console.log(`Done. Synced ${synced} Vercel project(s).`);
  if (synced === 0) {
    console.log("No matching Vercel project found for this token.");
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
