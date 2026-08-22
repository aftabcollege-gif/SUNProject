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

type StoreForm = { name: string; slug: string; domain: string; theme: string; description: string };

export default function VendorStorePage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [vendor, setVendor] = useState<VendorRow | null>(null);
  const [stores, setStores] = useState<StoreListRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<StoreForm>({ name: "", slug: "", domain: "", theme: "minimalism", description: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [v, s] = await Promise.all([
        vendorService.myVendor(token),
        vendorService.ownedStores(token).catch(() => [] as StoreListRow[]),
      ]);
      setVendor(v);
      setStores(s);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت اطلاعات فروشگاه ناموفق بود.");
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
    setForm({ name: "", slug: "", domain: "", theme: "minimalism", description: "" });
  };

  const openEdit = (row: StoreListRow) => {
    const s = row.store as StoreListRow["store"] & { settings?: Record<string, unknown> };
    setEditingId(s.id);
    setForm({
      name: s.name,
      slug: s.slug,
      domain: String(s.settings?.domain ?? ""),
      theme: String(s.settings?.defaultTheme ?? "minimalism"),
      description: String(s.settings?.description ?? ""),
    });
  };

  const submit = async () => {
    if (!token) return;
    if (form.name.trim().length < 2 || form.slug.trim().length < 2) {
      setError("نام و شناسه فروشگاه الزامی است.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        slug: sanitizeSlug(form.slug),
        settings: { domain: form.domain.trim(), defaultTheme: form.theme, description: form.description.trim() },
      };
      if (editingId) {
        await vendorService.updateStore(editingId, payload, token);
        flash("فروشگاه ویرایش شد.");
      } else {
        await vendorService.createStore(payload, token);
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

  return (
    <AppShell>
      <section className="surface rounded-3xl p-5">
        <h2 className="text-2xl font-bold">فروشگاه و پروفایل فروشنده</h2>
        <p className="text-sm text-muted">اطلاعات شرکت، ساخت و ویرایش فروشگاه‌ها</p>
      </section>

      {error ? <FormError message={error} /> : null}
      {msg ? <FormSuccess message={msg} /> : null}

      {vendor ? (
        <section className="surface rounded-3xl p-6">
          <h3 className="text-lg font-bold">{vendor.legalName}</h3>
          <div className="mt-2 grid gap-2 text-sm md:grid-cols-2">
            <div>
              <span className="text-muted">شناسه ملی:</span>{" "}
              <span dir="ltr">{vendor.nationalId}</span>
            </div>
            <div>
              <span className="text-muted">وضعیت:</span>{" "}
              {vendor.verificationStatus === "verified"
                ? "تایید شده"
                : vendor.verificationStatus === "pending"
                  ? "در انتظار تایید"
                  : vendor.verificationStatus}
            </div>
            <div>
              <span className="text-muted">برند:</span>{" "}
              {String(vendor.businessInfo?.brand ?? "—")}
            </div>
            <div>
              <span className="text-muted">وب‌سایت:</span>{" "}
              <span dir="ltr">{String(vendor.businessInfo?.website ?? "—")}</span>
            </div>
          </div>
        </section>
      ) : loading ? (
        <section className="surface rounded-3xl p-6 text-muted">در حال بارگذاری…</section>
      ) : (
        <section className="surface rounded-3xl p-6">
          <FormError message="برای این حساب، فروشنده‌ای ثبت نشده است. با ادمین تماس بگیرید." />
        </section>
      )}

      <section className="surface rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold">{editingId ? "ویرایش فروشگاه" : "فروشگاه جدید"}</h3>
          {!editingId && stores.length > 0 ? (
            <button className="btn-secondary text-xs" onClick={openCreate}>+ فروشگاه جدید</button>
          ) : null}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Input placeholder="نام فروشگاه" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input placeholder="شناسه (slug)" dir="ltr" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          <Input placeholder="دامنه (سایت اختصاصی)" dir="ltr" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} />
          <Select value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })}>
            {THEMES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </Select>
          <Input
            placeholder="توضیح فروشگاه"
            className="md:col-span-2"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <div className="mt-4 flex gap-2">
          <button className="btn-primary" disabled={busy} onClick={submit}>
            {busy ? "در حال ذخیره…" : editingId ? "ذخیره تغییرات" : "ایجاد فروشگاه"}
          </button>
          {editingId ? <button className="btn-ghost" onClick={() => setEditingId(null)}>انصراف</button> : null}
        </div>
      </section>

      <section className="surface overflow-x-auto rounded-3xl p-4">
        <h3 className="mb-3 font-bold">فروشگاه‌های من</h3>
        <table className="w-full min-w-[44rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-right text-muted">
              <th className="p-3">فروشگاه</th>
              <th className="p-3">دامنه / تم</th>
              <th className="p-3">وضعیت</th>
              <th className="p-3 text-left">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {stores.length === 0 ? (
              <tr><td colSpan={4} className="p-6 text-center text-muted">فروشگاهی ایجاد نشده است.</td></tr>
            ) : (
              stores.map((row) => {
                const s = row.store as StoreListRow["store"] & { settings?: Record<string, unknown> };
                const theme = String(s.settings?.defaultTheme ?? "minimalism");
                return (
                  <tr key={s.id} className="border-b border-[var(--color-border)] last:border-0">
                    <td className="p-3">
                      <div className="font-medium">{s.name}</div>
                      <div className="text-xs text-muted" dir="ltr">/{s.slug}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-xs" dir="ltr">{String(s.settings?.domain ?? "—")}</div>
                      <div className="text-xs text-muted">{THEMES.find((t) => t.value === theme)?.label ?? theme}</div>
                    </td>
                    <td className="p-3 text-xs">
                      {s.status === "active" ? "فعال" : s.status === "draft" ? "پیش‌نویس" : "غیرفعال"}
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
                              setError(err instanceof ApiClientError ? err.message : "غیرفعال‌سازی ناموفق بود.");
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
