"use client";

import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@/services/api-client";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import { FormError } from "@/components/forms/Form";
import { formatToman, toPersianDigits } from "@/utils/persian";

type PaymentRow = {
  payment: {
    id: string;
    gateway: string;
    amount: string;
    status: string;
    transactionRef: string | null;
    createdAt: string;
    paidAt: string | null;
  };
  orderNo: string;
  customerName: string;
  storeName: string;
};

const statusLabel: Record<string, string> = {
  pending: "در انتظار",
  paid: "پرداخت‌شده",
  failed: "ناموفق",
  refunded: "مسترد‌شده",
};

export default function AdminPaymentPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setRows(await apiClient<PaymentRow[]>("/api/v1/commerce/payments", { method: "GET" }, token));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت پرداخت‌ها ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  const filtered = rows.filter((r) => !statusFilter || r.payment.status === statusFilter);
  const paidTotal = rows.filter((r) => r.payment.status === "paid").reduce((acc, r) => acc + Number(r.payment.amount || 0), 0);

  return (
    <AppShell>
      <section className="surface rounded-3xl p-5">
        <h2 className="text-2xl font-bold">مدیریت پرداخت</h2>
        <p className="text-sm text-muted">وضعیت پرداخت‌های درگاه و تسویه فروشگاه‌ها</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-[var(--color-border)] p-3">
            <p className="text-xs text-muted">پرداخت‌ها</p>
            <p className="text-xl font-bold">{toPersianDigits(rows.length)}</p>
          </div>
          <div className="rounded-2xl border border-[var(--color-border)] p-3">
            <p className="text-xs text-muted">پرداخت موفق</p>
            <p className="text-xl font-bold" dir="ltr">{formatToman(paidTotal)}</p>
          </div>
          <select className="input-base self-end" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">همه وضعیت‌ها</option>
            {Object.entries(statusLabel).map(([val, label]) => (
              <option key={val} value={val}>{label}</option>
            ))}
          </select>
        </div>
      </section>

      {error ? <FormError message={error} /> : null}

      <section className="surface overflow-x-auto rounded-3xl p-4">
        <table className="w-full min-w-[52rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-right text-muted">
              <th className="p-3">سفارش</th>
              <th className="p-3">درگاه</th>
              <th className="p-3">مبلغ</th>
              <th className="p-3">وضعیت</th>
              <th className="p-3">تاریخ</th>
              <th className="p-3">مرجع تراکنش</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted">در حال بارگذاری…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted">پرداختی ثبت نشده است.</td></tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.payment.id} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="p-3">
                    <div className="font-medium" dir="ltr">{row.orderNo}</div>
                    <div className="text-xs text-muted">{row.storeName} · {row.customerName}</div>
                  </td>
                  <td className="p-3" dir="ltr">{row.payment.gateway}</td>
                  <td className="p-3" dir="ltr">{formatToman(row.payment.amount)}</td>
                  <td className="p-3">
                    <span className={`text-xs ${row.payment.status === "paid" ? "text-[var(--color-success)]" : row.payment.status === "failed" ? "text-[var(--color-error)]" : "text-[var(--color-muted-text)]"}`}>
                      {statusLabel[row.payment.status] ?? row.payment.status}
                    </span>
                  </td>
                  <td className="p-3 text-xs text-muted">{new Date(row.payment.createdAt).toLocaleString("fa-IR")}</td>
                  <td className="p-3 text-xs text-muted" dir="ltr">{row.payment.transactionRef ?? "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}
