"use client";

import { useCallback, useEffect, useState } from "react";
import { adminService, type SystemConfigRow } from "@/services/admin-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import { FormError, FormSuccess } from "@/components/forms/Form";
import { Input } from "@/components/forms/Fields";
import { sanitizeSlug } from "@/utils/persian";

const PRESET_KEYS = [
  { key: "platform.default_currency", label: "واحد پول" },
  { key: "platform.commission_default", label: "کمیسیون پیش‌فرض پلتفرم" },
  { key: "store.default_theme", label: "تم پیش‌فرض فروشگاه" },
  { key: "campaign.contact_whatsapp", label: "شماره پشتیبانی" },
];

export default function AdminSettingsPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [configs, setConfigs] = useState<SystemConfigRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("{}");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const rows = await adminService.systemConfigs(token);
      setConfigs(rows);
      setDrafts(Object.fromEntries(rows.map((r) => [r.key, JSON.stringify(r.value, null, 2)])));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت تنظیمات ناموفق بود.");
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

  const save = async (key: string) => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const value = JSON.parse(drafts[key] ?? "{}");
      await adminService.upsertSystemConfig({ key, value }, token);
      flash(`تنظیم «${key}» ذخیره شد.`);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "JSON یا ذخیره نامعتبر است.");
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    if (!token) return;
    const key = sanitizeSlug(newKey);
    if (!key) {
      setError("کلید تنظیم را وارد کنید.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const value = JSON.parse(newValue);
      await adminService.upsertSystemConfig({ key, value }, token);
      setNewKey("");
      setNewValue("{}");
      flash("تنظیم جدید ایجاد شد.");
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "JSON یا ذخیره نامعتبر است.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (key: string) => {
    if (!token) return;
    if (!confirm(`تنظیم «${key}» حذف شود؟`)) return;
    try {
      await adminService.deleteSystemConfig(key, token);
      flash("تنظیم حذف شد.");
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "حذف ناموفق بود.");
    }
  };

  return (
    <AppShell>
      <section className="surface rounded-3xl p-5">
        <h2 className="text-2xl font-bold">تنظیمات سامانه</h2>
        <p className="text-sm text-muted">مقادیر کلیدی پلتفرم (پول، کمیسیون پیش‌فرض، تم و…) — JSON معتبر</p>
      </section>

      {error ? <FormError message={error} /> : null}
      {msg ? <FormSuccess message={msg} /> : null}

      <section className="surface rounded-3xl p-6">
        <h3 className="text-lg font-bold">تنظیم جدید</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_2fr_auto] md:items-end">
          <div>
            <label className="field-label">کلید</label>
            <Input
              dir="ltr"
              placeholder="مثلاً platform.commission_default"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {PRESET_KEYS.map((p) => (
                <button key={p.key} type="button" className="btn-ghost text-[11px]" onClick={() => setNewKey(p.key)}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="field-label">مقدار (JSON)</label>
            <textarea
              className="input-base min-h-[5rem] resize-y font-mono text-xs"
              dir="ltr"
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
            />
          </div>
          <button className="btn-primary" disabled={busy} onClick={create}>ایجاد / ذخیره</button>
        </div>
      </section>

      {loading ? (
        <section className="surface rounded-3xl p-6 text-muted">در حال بارگذاری…</section>
      ) : configs.length === 0 ? (
        <section className="surface rounded-3xl p-6 text-muted">تنظیمی ثبت نشده است.</section>
      ) : (
        configs.map((c) => (
          <section key={c.key} className="surface rounded-3xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold" dir="ltr">{c.key}</h4>
                <p className="text-xs text-muted">
                  {c.isSecretRef ? "مرجع راز (Secret Ref)" : "مقدار عمومی"} · آخرین تغییر:{" "}
                  {new Date(c.updatedAt).toLocaleString("fa-IR")}
                </p>
              </div>
              <div className="flex gap-2">
                <button className="btn-secondary text-xs" disabled={busy} onClick={() => save(c.key)}>ذخیره</button>
                <button className="btn-ghost text-xs text-[var(--color-error)]" onClick={() => remove(c.key)}>حذف</button>
              </div>
            </div>
            <textarea
              className="input-base mt-3 min-h-[6rem] w-full resize-y font-mono text-xs"
              dir="ltr"
              value={drafts[c.key] ?? ""}
              onChange={(e) => setDrafts((prev) => ({ ...prev, [c.key]: e.target.value }))}
            />
          </section>
        ))
      )}
    </AppShell>
  );
}
