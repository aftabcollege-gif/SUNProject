"use client";

import { useCallback, useEffect, useState } from "react";
import { adminService, type CrmInteractionRow, type CustomerStatsRow } from "@/services/admin-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import { FormError, FormSuccess } from "@/components/forms/Form";
import { Input, Select } from "@/components/forms/Fields";

export default function AdminCrmPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [interactions, setInteractions] = useState<CrmInteractionRow[]>([]);
  const [customers, setCustomers] = useState<CustomerStatsRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({ customerId: "", channel: "whatsapp", subject: "", detail: "" });

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [i, c] = await Promise.all([
        adminService.crmInteractions(undefined, token),
        adminService.customers(token).catch(() => [] as CustomerStatsRow[]),
      ]);
      setInteractions(i);
      setCustomers(c);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت تعاملات ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  const submit = async () => {
    if (!token) return;
    if (!form.customerId || form.subject.trim().length < 2 || form.detail.trim().length < 3) {
      setError("مشتری، موضوع و شرح را کامل وارد کنید.");
      return;
    }
    try {
      await adminService.createCrmInteraction(
        { customerId: form.customerId, channel: form.channel, subject: form.subject.trim(), detail: form.detail.trim() },
        token
      );
      setForm({ ...form, subject: "", detail: "" });
      setMsg("تعامل CRM ثبت شد.");
      setInteractions(await adminService.crmInteractions(undefined, token));
      setTimeout(() => setMsg(null), 2000);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ثبت ناموفق بود.");
    }
  };

  return (
    <AppShell>
      <section className="surface rounded-3xl p-5">
        <h2 className="text-2xl font-bold">CRM و تعاملات مشتری</h2>
        <p className="text-sm text-muted">ثبت و پیگیری ارتباطات با مشتریان در کانال‌های مختلف</p>
      </section>

      {error ? <FormError message={error} /> : null}
      {msg ? <FormSuccess message={msg} /> : null}

      <section className="surface rounded-3xl p-6">
        <h3 className="text-lg font-bold">ثبت تعامل جدید</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
            <option value="">— انتخاب مشتری —</option>
            {customers.map((c) => (
              <option key={c.customer.id} value={c.customer.id}>{c.user.fullName} ({c.user.phone})</option>
            ))}
          </Select>
          <Select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
            <option value="whatsapp">واتساپ</option>
            <option value="instagram">اینستاگرام</option>
            <option value="phone">تلفن</option>
            <option value="email">ایمیل</option>
            <option value="in_person">حضوری</option>
          </Select>
          <Input placeholder="موضوع" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          <Input placeholder="شرح تعامل" value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} />
        </div>
        <button className="btn-primary mt-4" onClick={submit}>ثبت تعامل</button>
      </section>

      <section className="surface overflow-x-auto rounded-3xl p-4">
        <table className="w-full min-w-[48rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-right text-muted">
              <th className="p-3">تاریخ</th>
              <th className="p-3">کانال</th>
              <th className="p-3">موضوع</th>
              <th className="p-3">شرح</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="p-6 text-center text-muted">در حال بارگذاری…</td></tr>
            ) : interactions.length === 0 ? (
              <tr><td colSpan={4} className="p-6 text-center text-muted">تعاملی ثبت نشده است.</td></tr>
            ) : (
              interactions.map((i) => (
                <tr key={i.id} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="p-3 text-xs text-muted">{new Date(i.createdAt).toLocaleString("fa-IR")}</td>
                  <td className="p-3">{i.channel}</td>
                  <td className="p-3 font-medium">{i.subject}</td>
                  <td className="p-3 text-muted">{i.detail}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}
