"use client";

import { useCallback, useEffect, useState } from "react";
import { adminService, type OrderStatusRow } from "@/services/admin-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import { FormError, FormSuccess } from "@/components/forms/Form";
import { formatToman, toPersianDigits } from "@/utils/persian";

const STATUS_OPTIONS = [
  { value: "created", label: "ایجادشده" },
  { value: "confirmed", label: "تاییدشده" },
  { value: "processing", label: "در حال پردازش" },
  { value: "shipping", label: "ارسال‌شده" },
  { value: "completed", label: "تکمیل‌شده" },
  { value: "cancelled", label: "لغوشده" },
];

export default function AdminOrdersPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [orders, setOrders] = useState<OrderStatusRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [storeFilter, setStoreFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setOrders(await adminService.orders(token));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت سفارش‌ها ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  const changeStatus = async (row: OrderStatusRow, nextStatus: string) => {
    if (!token) return;
    setBusyId(row.order.id);
    setError(null);
    try {
      await adminService.updateOrderStatus(row.order.id, nextStatus, token);
      setMsg(`وضعیت سفارش ${row.order.orderNo} به ${STATUS_OPTIONS.find((s) => s.value === nextStatus)?.label ?? nextStatus} تغییر کرد.`);
      setOrders((prev) =>
        prev.map((o) => (o.order.id === row.order.id ? { ...o, order: { ...o.order, status: nextStatus } } : o))
      );
      setTimeout(() => setMsg(null), 2500);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "تغییر وضعیت ناموفق بود.");
    } finally {
      setBusyId(null);
    }
  };

  const stores = Array.from(new Set(orders.map((o) => o.storeName))).sort();
  const filtered = orders.filter(
    (o) =>
      (!storeFilter || o.storeName === storeFilter) &&
      (!statusFilter || o.order.status === statusFilter)
  );

  return (
    <AppShell>
      <section className="surface rounded-3xl p-5">
        <h2 className="text-2xl font-bold">مدیریت سفارشات</h2>
        <p className="text-sm text-muted">پایش کل سفارشات پلتفرم و تغییر وضعیت</p>
      </section>

      {error ? <FormError message={error} /> : null}
      {msg ? <FormSuccess message={msg} /> : null}

      <section className="surface flex flex-wrap items-center gap-3 rounded-3xl p-4">
        <select className="input-base max-w-[14rem]" value={storeFilter} onChange={(e) => setStoreFilter(e.target.value)}>
          <option value="">همه فروشگاه‌ها</option>
          {stores.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select className="input-base max-w-[12rem]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">همه وضعیت‌ها</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <span className="text-sm text-muted">{toPersianDigits(filtered.length)} سفارش</span>
      </section>

      <section className="surface overflow-x-auto rounded-3xl p-4">
        <table className="w-full min-w-[56rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-right text-muted">
              <th className="p-3">سفارش</th>
              <th className="p-3">فروشگاه</th>
              <th className="p-3">مشتری</th>
              <th className="p-3">مبلغ</th>
              <th className="p-3">تاریخ</th>
              <th className="p-3 text-left">وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted">در حال بارگذاری…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted">سفارشی یافت نشد.</td></tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.order.id} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="p-3 font-medium" dir="ltr">{row.order.orderNo}</td>
                  <td className="p-3">{row.storeName}</td>
                  <td className="p-3">
                    <div>{row.customerName}</div>
                    <div className="text-xs text-muted" dir="ltr">{row.customerPhone}</div>
                  </td>
                  <td className="p-3" dir="ltr">{formatToman(row.order.totalAmount)}</td>
                  <td className="p-3 text-xs text-muted">{new Date(row.order.createdAt).toLocaleString("fa-IR")}</td>
                  <td className="p-3">
                    <select
                      className="input-base h-9 px-2 text-xs"
                      value={row.order.status}
                      disabled={busyId === row.order.id}
                      onChange={(e) => changeStatus(row, e.target.value)}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}
