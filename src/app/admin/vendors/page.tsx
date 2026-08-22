"use client";

import { useCallback, useEffect, useState } from "react";
import { vendorService, type VendorRow, type StoreListRow } from "@/services/vendor-service";
import { adminService } from "@/services/admin-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import { FormError, FormSuccess } from "@/components/forms/Form";
import { Input, Select } from "@/components/forms/Fields";
import { toPersianDigits } from "@/utils/persian";

type VendorForm = {
  legalName: string;
  nationalId: string;
  ownerFullName: string;
  ownerPhone: string;
  ownerPassword: string;
  website: string;
  brand: string;
  type: string;
};

const emptyForm: VendorForm = {
  legalName: "",
  nationalId: "",
  ownerFullName: "",
  ownerPhone: "",
  ownerPassword: "",
  website: "",
  brand: "",
  type: "candle_party",
};

const statusLabel: Record<string, string> = {
  pending: "در انتظار تایید",
  verified: "تایید شده",
  suspended: "مسدود",
  rejected: "رد شده",
};

export default function AdminVendorsPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [vendors, setVendors] = useState<VendorRow[]>([]);
  const [stores, setStores] = useState<StoreListRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [editing, setEditing] = useState<VendorRow | null>(null);
  const [form, setForm] = useState<VendorForm>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [v, s] = await Promise.all([vendorService.listVendors(token), vendorService.allStores(token).catch(() => [] as StoreListRow[])]);
      setVendors(v);
      setStores(s);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت فروشندگان ناموفق بود.");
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
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (v: VendorRow) => {
    setEditing(v);
    setForm({
      legalName: v.legalName,
      nationalId: v.nationalId,
      ownerFullName: "",
      ownerPhone: "",
      ownerPassword: "",
      website: String(v.businessInfo?.website ?? ""),
      brand: String(v.businessInfo?.brand ?? ""),
      type: String(v.businessInfo?.type ?? ""),
    });
    setShowForm(true);
  };

  const submit = async () => {
    if (!token) return;
    if (form.legalName.trim().length < 2 || form.nationalId.trim().length < 6) {
      setError("نام حقوقی و شناسه ملی را کامل وارد کنید.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (editing) {
        await vendorService.updateVendor(
          editing.id,
          {
            legalName: form.legalName.trim(),
            nationalId: form.nationalId.trim(),
            businessInfo: {
              website: form.website.trim(),
              brand: form.brand.trim(),
              type: form.type,
            },
          },
          token
        );
        flash("فروشنده ویرایش شد.");
      } else {
        await vendorService.createVendor(
          {
            legalName: form.legalName.trim(),
            nationalId: form.nationalId.trim(),
            ownerFullName: form.ownerFullName.trim() || undefined,
            ownerPhone: form.ownerPhone.trim() || undefined,
            ownerPassword: form.ownerPassword.trim() || undefined,
            businessInfo: {
              website: form.website.trim(),
              brand: form.brand.trim(),
              type: form.type,
            },
          },
          token
        );
        flash("فروشنده ایجاد شد.");
      }
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ذخیره ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (v: VendorRow, status: VendorRow["verificationStatus"]) => {
    if (!token) return;
    try {
      await vendorService.updateVendor(v.id, { verificationStatus: status }, token);
      flash(`وضعیت «${v.legalName}» به ${statusLabel[status]} تغییر کرد.`);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "تغییر وضعیت ناموفق بود.");
    }
  };

  const filtered = vendors.filter((v) => {
    const q = filter.trim();
    if (!q) return true;
    return [v.legalName, v.nationalId, String(v.businessInfo?.brand ?? "")].some((x) => x.toLowerCase().includes(q.toLowerCase()));
  });

  const storesOf = (vendorId: string) => stores.filter((s) => s.vendorId === vendorId).length;

  return (
    <AppShell>
      <section className="surface flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div>
          <h2 className="text-2xl font-bold">مدیریت فروشندگان</h2>
          <p className="text-sm text-muted">افزودن، ویرایش، تایید و مسدودسازی فروشندگان پلتفرم</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>+ فروشنده جدید</button>
      </section>

      {error ? <FormError message={error} /> : null}
      {msg ? <FormSuccess message={msg} /> : null}

      {showForm ? (
        <section className="surface rounded-3xl p-6">
          <h3 className="text-lg font-bold">{editing ? `ویرایش فروشنده: ${editing.legalName}` : "فروشنده جدید"}</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Input
              placeholder="نام حقوقی (مثلاً سان کندل)"
              value={form.legalName}
              onChange={(e) => setForm({ ...form, legalName: e.target.value })}
            />
            <Input
              placeholder="شناسه ملی"
              dir="ltr"
              value={form.nationalId}
              onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
            />
            {!editing ? (
              <>
                <Input
                  placeholder="نام مالک / مدیر (اختیاری)"
                  value={form.ownerFullName}
                  onChange={(e) => setForm({ ...form, ownerFullName: e.target.value })}
                />
                <Input
                  placeholder="موبایل مالک (۰۹۱۲…)"
                  dir="ltr"
                  value={form.ownerPhone}
                  onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
                />
                <Input
                  placeholder="رمز عبور اولیه (اختیاری، پیش‌فرض Vendor@1403)"
                  type="password"
                  dir="ltr"
                  value={form.ownerPassword}
                  onChange={(e) => setForm({ ...form, ownerPassword: e.target.value })}
                />
              </>
            ) : null}
            <Input
              placeholder="وب‌سایت"
              dir="ltr"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
            />
            <Input
              placeholder="برند"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
            />
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="candle_party">شمع و جشن</option>
              <option value="confectionery">قنادی</option>
              <option value="decor">دکور</option>
              <option value="other">سایر</option>
            </Select>
          </div>
          <div className="mt-4 flex gap-2">
            <button className="btn-primary" disabled={busy} onClick={submit}>
              {busy ? "در حال ذخیره…" : "ذخیره"}
            </button>
            <button className="btn-ghost" onClick={() => setShowForm(false)}>انصراف</button>
          </div>
        </section>
      ) : null}

      <section className="surface rounded-3xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <input
            className="input-base max-w-xs"
            placeholder="جستجوی فروشنده / برند…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <span className="text-sm text-muted">{toPersianDigits(filtered.length)} فروشنده</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-right text-muted">
                <th className="p-3">فروشنده</th>
                <th className="p-3">برند / وب‌سایت</th>
                <th className="p-3">شناسه ملی</th>
                <th className="p-3">فروشگاه‌ها</th>
                <th className="p-3">وضعیت</th>
                <th className="p-3 text-left">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="p-6 text-center text-muted">در حال بارگذاری…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-muted">فروشنده‌ای یافت نشد.</td></tr>
              ) : (
                filtered.map((v) => (
                  <tr key={v.id} className="border-b border-[var(--color-border)] last:border-0">
                    <td className="p-3">
                      <div className="font-medium">{v.legalName}</div>
                      <div className="text-xs text-muted" dir="ltr">{v.nationalId}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-sm">{String(v.businessInfo?.brand ?? "—")}</div>
                      <div className="text-xs text-muted" dir="ltr">{String(v.businessInfo?.website ?? "—")}</div>
                    </td>
                    <td className="p-3" dir="ltr">{v.nationalId}</td>
                    <td className="p-3">{toPersianDigits(storesOf(v.id))}</td>
                    <td className="p-3">
                      <select
                        className="input-base h-9 px-2 text-xs"
                        value={v.verificationStatus}
                        onChange={(e) => setStatus(v, e.target.value as VendorRow["verificationStatus"])}
                      >
                        {Object.entries(statusLabel).map(([val, label]) => (
                          <option key={val} value={val}>{label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end gap-2">
                        <button className="btn-ghost text-xs" onClick={() => openEdit(v)}>ویرایش</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
