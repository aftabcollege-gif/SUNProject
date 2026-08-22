"use client";

import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@/services/api-client";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import { FormError } from "@/components/forms/Form";

type AuditRow = {
  id: string;
  action: string;
  resource: string;
  resourceId: string;
  messageFa: string;
  createdAt: string;
  actorUserId: string | null;
};

export default function AdminAuditPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setRows(await apiClient<AuditRow[]>("/api/v1/system/audit-logs", { method: "GET" }, token));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت گزارش ممیزی ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  return (
    <AppShell>
      <section className="surface rounded-3xl p-5">
        <h2 className="text-2xl font-bold">گزارش ممیزی (Audit Logs)</h2>
        <p className="text-sm text-muted">تراکنش‌ها و تغییرات ثبت‌شده در سامانه</p>
      </section>

      {error ? <FormError message={error} /> : null}

      <section className="surface overflow-x-auto rounded-3xl p-4">
        <table className="w-full min-w-[52rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-right text-muted">
              <th className="p-3">زمان</th>
              <th className="p-3">عملیات</th>
              <th className="p-3">منبع</th>
              <th className="p-3">شرح</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="p-6 text-center text-muted">در حال بارگذاری…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={4} className="p-6 text-center text-muted">رکوردی ثبت نشده است.</td></tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="p-3 text-xs text-muted">{new Date(r.createdAt).toLocaleString("fa-IR")}</td>
                  <td className="p-3"><code className="text-xs" dir="ltr">{r.action}</code></td>
                  <td className="p-3">
                    <div className="text-xs">{r.resource}</div>
                    <div className="text-[11px] text-muted" dir="ltr">{r.resourceId.slice(0, 8)}</div>
                  </td>
                  <td className="p-3">{r.messageFa}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}
