"use client";

import { useCallback, useEffect, useState } from "react";
import {
  adminService,
  type ActivityRow,
  type CrmInteractionRow,
  type CustomerStatsRow,
} from "@/services/admin-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import { FormError, FormSuccess } from "@/components/forms/Form";
import { Input, Select } from "@/components/forms/Fields";
import { formatToman, toPersianDigits } from "@/utils/persian";

export default function AdminCustomersPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [customers, setCustomers] = useState<CustomerStatsRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [selected, setSelected] = useState<CustomerStatsRow | null>(null);
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [interactions, setInteractions] = useState<CrmInteractionRow[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  const [note, setNote] = useState({ channel: "whatsapp", subject: "", detail: "" });

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setCustomers(await adminService.customers(token));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت مشتریان ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  const openDetail = async (row: CustomerStatsRow) => {
    setSelected(row);
    setDetailLoading(true);
    setError(null);
    try {
      const [a, i] = await Promise.all([
        adminService.customerActivities(row.customer.id, token),
        adminService.crmInteractions(row.customer.id, token).catch(() => [] as CrmInteractionRow[]),
      ]);
      setActivities(a);
      setInteractions(i);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت جزئیات مشتری ناموفق بود.");
    } finally {
      setDetailLoading(false);
    }
  };

  const submitNote = async () => {
    if (!token || !selected) return;
    if (note.subject.trim().length < 2 || note.detail.trim().length < 3) {
      setError("موضوع و شرح تعامل را وارد کنید.");
      return;
    }
    try {
      await adminService.createCrmInteraction(
        {
          customerId: selected.customer.id,
          channel: note.channel,
          subject: note.subject.trim(),
          detail: note.detail.trim(),
        },
        token
      );
      setNote({ channel: note.channel, subject: "", detail: "" });
      setMsg("تعامل CRM ثبت شد.");
      setInteractions(await adminService.crmInteractions(selected.customer.id, token).catch(() => [] as CrmInteractionRow[]));
      setTimeout(() => setMsg(null), 2000);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ثبت تعامل ناموفق بود.");
    }
  };

  return (
    <AppShell>
      <section className="surface rounded-3xl p-5">
        <h2 className="text-2xl font-bold">مدیریت مشتریان</h2>
        <p className="text-sm text-muted">فهرست کامل مشتریان، آمار خرید و تعاملات CRM</p>
      </section>

      {error ? <FormError message={error} /> : null}
      {msg ? <FormSuccess message={msg} /> : null}

      <section className="surface overflow-x-auto rounded-3xl p-4">
        <table className="w-full min-w-[52rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-right text-muted">
              <th className="p-3">مشتری</th>
              <th className="p-3">موبایل</th>
              <th className="p-3">سفارش‌ها</th>
              <th className="p-3">مجموع خرید</th>
              <th className="p-3">آخرین خرید</th>
              <th className="p-3 text-left">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted">در حال بارگذاری…</td></tr>
            ) : customers.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted">مشتری‌ای ثبت نشده است.</td></tr>
            ) : (
              customers.map((c) => (
                <tr key={c.customer.id} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="p-3 font-medium">{c.user.fullName}</td>
                  <td className="p-3" dir="ltr">{c.user.phone}</td>
                  <td className="p-3">{toPersianDigits(c.orderCount)}</td>
                  <td className="p-3" dir="ltr">{formatToman(c.totalAmount)}</td>
                  <td className="p-3 text-xs text-muted">
                    {c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleString("fa-IR") : "—"}
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end">
                      <button className="btn-secondary text-xs" onClick={() => openDetail(c)}>جزئیات</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {selected ? (
        <section className="surface rounded-3xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-bold">{selected.user.fullName}</h3>
              <p className="text-sm text-muted" dir="ltr">{selected.user.phone}</p>
              <p className="mt-1 text-xs text-muted">
                {toPersianDigits(selected.orderCount)} سفارش · {formatToman(selected.totalAmount)} تومان
              </p>
            </div>
            <button className="btn-ghost text-xs" onClick={() => setSelected(null)}>بستن</button>
          </div>

          {detailLoading ? (
            <p className="mt-4 text-sm text-muted">در حال بارگذاری جزئیات…</p>
          ) : (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div>
                <h4 className="mb-2 font-semibold">فعالیت‌های اخیر</h4>
                {activities.length === 0 ? (
                  <p className="text-sm text-muted">فعالیتی ثبت نشده است.</p>
                ) : (
                  <ul className="space-y-2">
                    {activities.slice(0, 10).map((a) => (
                      <li key={a.id} className="rounded-xl border border-[var(--color-border)] p-3 text-sm">
                        <span className="font-medium">{a.type}</span>
                        <span className="block text-xs text-muted">
                          {new Date(a.createdAt).toLocaleString("fa-IR")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h4 className="mb-2 font-semibold">تعاملات CRM</h4>
                <ul className="space-y-2">
                  {interactions.slice(0, 10).map((i) => (
                    <li key={i.id} className="rounded-xl border border-[var(--color-border)] p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">{i.subject}</span>
                        <span className="text-xs text-muted">{i.channel}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted">{i.detail}</p>
                    </li>
                  ))}
                  {interactions.length === 0 ? <li className="text-sm text-muted">تعاملی ثبت نشده است.</li> : null}
                </ul>

                <div className="mt-4 space-y-2 rounded-2xl border border-dashed border-[var(--color-border)] p-3">
                  <h5 className="text-sm font-semibold">ثبت تعامل جدید</h5>
                  <Select value={note.channel} onChange={(e) => setNote({ ...note, channel: e.target.value })}>
                    <option value="whatsapp">واتساپ</option>
                    <option value="instagram">اینستاگرام</option>
                    <option value="phone">تلفن</option>
                    <option value="email">ایمیل</option>
                    <option value="in_person">حضوری</option>
                  </Select>
                  <Input
                    placeholder="موضوع"
                    value={note.subject}
                    onChange={(e) => setNote({ ...note, subject: e.target.value })}
                  />
                  <Input
                    placeholder="شرح تعامل"
                    value={note.detail}
                    onChange={(e) => setNote({ ...note, detail: e.target.value })}
                  />
                  <button className="btn-secondary w-full text-sm" onClick={submitNote}>ثبت تعامل</button>
                </div>
              </div>
            </div>
          )}
        </section>
      ) : null}
    </AppShell>
  );
}
