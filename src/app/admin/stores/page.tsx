"use client";

import { useCallback, useEffect, useState } from "react";
import { vendorService, type StoreListRow, type VendorRow } from "@/services/vendor-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import { FormError, FormSuccess } from "@/components/forms/Form";
import { Input, Select } from "@/components/forms/Fields";
import { sanitizeSlug } from "@/utils/persian";

const THEMES = [
  { value: "minimalism", label: "مینیمالیسم" },
  { value: "glassmorphism", label: "گلس‌مورفیسم" },
  { value: "neomorphism", label: "نئومورفیسم" },
  { value: "skeuomorphism", label: "اسکیومورفیسم" },
  { value: "spatial", label: "فضامحور" },
  { value: "liquid-glass", label: "لیکوئید گلس" },
];

type StoreForm = {
  name: string;
  slug: string;
  vendorId: string;
  domain: string;
  theme: string;
  description: string;
};

const emptyForm: StoreForm = { name: "", slug: "", vendorId: "", domain: "", theme: "minimalism", description: "" };

const statusLabel: Record<string, string> = { draft: "پیش‌نویس", active: "فعال", inactive: "غیرفعال" };

export default function AdminStoresPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [stores, setStores] = useState<StoreListRow[]>([]);
  const [vendors, setVendors] = useState<VendorRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<StoreForm>(emptyForm);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [s, v] = await Promise.all([
        vendorService.allStores(token),
        vendorService.listVendors(token).catch(() => [] as VendorRow[]),
      ]);
      setStores(s);
      setVendors(v);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت فروشگاه‌ها ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  const flash = (text: string) => {
    setMsg(text);
    setError(null);
    setTimeout(() => setMsg(null), 2500);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, vendorId: vendors[0]?.id ?? "" });
  };

  const openEdit = (row: StoreListRow) => {
    const s = row.store as StoreListRow["store"] & { settings?: Record<string, unknown> };
    setEditingId(s.id);
    setForm({
      name: s.name,
      slug: s.slug,
      vendorId: row.vendorId,
      domain: String(s.settings?.domain ?? ""),
      theme: String(s.settings?.defaultTheme ?? "minimalism"),
      description: String(s.settings?.description ?? ""),
    });
  };

  const submit = async () => {
    if (!token) return;
    if (form.name.trim().length < 2 || form.slug.trim().length < 2 || !form.vendorId) {
      setError("نام، شناسه و فروشنده را کامل وارد کنید.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        slug: sanitizeSlug(form.slug),
        settings: {
          domain: form.domain.trim(),
          defaultTheme: form.theme,
          description: form.description.trim(),
        },
      };
      if (editingId) {
        await vendorService.updateStore(editingId, payload, token);
        flash("فروشگاه ویرایش شد.");
      } else {
        await vendorService.createStoreForVendor(form.vendorId, payload, token);
        flash("فروشگاه ایجاد شد.");
      }
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ذخیره ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = async (storeId: string, status: "draft" | "active" | "inactive") => {
    if (!token) return;
    try {
      await vendorService.updateStore(storeId, { status }, token);
      flash("وضعیت فروشگاه تغییر کرد.");
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "تغییر وضعیت ناموفق بود.");
    }
  };

  return (
    <AppShell>
      <section className="surface flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div>
          <h2 className="text-2xl font-bold">مدیریت فروشگاه‌ها</h2>
          <p className="text-sm text-muted">ساخت، ویرایش، تم/دامنه و وضعیت فروشگاه‌ها</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ فروشگاه جدید</button>
      </section>

      {error ? <FormError message={error} /> : null}
      {msg ? <FormSuccess message={msg} /> : null}

      <section className="surface rounded-3xl p-6">
          <h3 className="text-lg font-bold">{editingId ? "ویرایش فروشگاه" : "فروشگاه جدید"}</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Input
              placeholder="نام فروشگاه"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              placeholder="شناسه (slug)"
              dir="ltr"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
            />
            <Select value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })}>
              <option value="">— انتخاب فروشنده —</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>{v.legalName}</option>
              ))}
            </Select>
            <Input
              placeholder="دامنه (مثلاً suncandel.ir)"
              dir="ltr"
              value={form.domain}
              onChange={(e) => setForm({ ...form, domain: e.target.value })}
            />
            <Select value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })}>
              {THEMES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </Select>
            <Input
              placeholder="توضیح کوتاه"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="mt-4 flex gap-2">
            <button className="btn-primary" disabled={busy} onClick={submit}>
              {busy ? "در حال ذخیره…" : "ذخیره"}
            </button>
            <button className="btn-ghost" onClick={() => setEditingId(null)}>انصراف</button>
          </div>
      </section>

      <section className="surface overflow-x-auto rounded-3xl p-4">
        <table className="w-full min-w-[52rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-right text-muted">
              <th className="p-3">فروشگاه</th>
              <th className="p-3">فروشنده</th>
              <th className="p-3">دامنه / تم</th>
              <th className="p-3">وضعیت</th>
              <th className="p-3 text-left">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center text-muted">در حال بارگذاری…</td></tr>
            ) : stores.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-muted">فروشگاه‌ای ثبت نشده است.</td></tr>
            ) : (
              stores.map((row) => {
                const s = row.store as StoreListRow["store"] & { settings?: Record<string, unknown> };
                const theme = String(s.settings?.defaultTheme ?? "minimalism");
                const themeLabel = THEMES.find((t) => t.value === theme)?.label ?? theme;
                return (
                  <tr key={s.id} className="border-b border-[var(--color-border)] last:border-0">
                    <td className="p-3">
                      <div className="font-medium">{s.name}</div>
                      <div className="text-xs text-muted" dir="ltr">/{s.slug}</div>
                    </td>
                    <td className="p-3">{row.legalName}</td>
                    <td className="p-3">
                      <div className="text-xs" dir="ltr">{String(s.settings?.domain ?? "—")}</div>
                      <div className="text-xs text-muted">{themeLabel}</div>
                    </td>
                    <td className="p-3">
                      <select
                        className="input-base h-9 px-2 text-xs"
                        value={s.status}
                        onChange={(e) => changeStatus(s.id, e.target.value as "draft" | "active" | "inactive")}
                      >
                        {Object.entries(statusLabel).map(([val, label]) => (
                          <option key={val} value={val}>{label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        <button className="btn-ghost text-xs" onClick={() => openEdit(row)}>ویرایش</button>
                        <button
                          className="btn-ghost text-xs text-[var(--color-error)]"
                          onClick={async () => {
                            if (!confirm("فروشگاه غیرفعال شود؟ (حذف نرم)")) return;
                            try {
                              await vendorService.archiveStore(s.id, token);
                              flash("فروشگاه غیرفعال شد.");
                              await load();
                            } catch (err) {
                              setError(err instanceof ApiClientError ? err.message : "خطا در غیرفعال‌سازی.");
                            }
                          }}
                        >
                          غیرفعال
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>
    </AppShell>
  );
}
