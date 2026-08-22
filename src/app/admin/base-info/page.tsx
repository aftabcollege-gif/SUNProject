"use client";

import { useCallback, useEffect, useState } from "react";
import { catalogService, type BaseList } from "@/services/catalog-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import { FormError, FormSuccess } from "@/components/forms/Form";
import { sanitizeSlug } from "@/utils/persian";

export default function AdminBaseInfoPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [lists, setLists] = useState<BaseList[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const [newList, setNewList] = useState({ code: "", label: "" });
  const [addItem, setAddItem] = useState<Record<string, { value: string; label: string }>>({});
  const [editing, setEditing] = useState<Record<string, { value: string; label: string; sortOrder: string; isActive: boolean }>>({});

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await catalogService.baseLists(token);
      setLists(data);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت لیست‌ها ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  const flash = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(null), 2500);
  };

  const createList = async () => {
    if (!token) return;
    const code = sanitizeSlug(newList.code);
    if (!code || !newList.label.trim()) {
      setError("کد و عنوان لیست را وارد کنید.");
      return;
    }
    try {
      await catalogService.createBaseList({ code, label: newList.label.trim() }, token);
      setNewList({ code: "", label: "" });
      flash("لیست پایه ایجاد شد.");
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ایجاد لیست ناموفق بود.");
    }
  };

  const submitAdd = async (code: string) => {
    if (!token) return;
    const draft = addItem[code];
    if (!draft?.value.trim() || !draft?.label.trim()) return;
    try {
      await catalogService.addBaseListItem(code, { value: draft.value.trim(), label: draft.label.trim() }, token);
      setAddItem((prev) => ({ ...prev, [code]: { value: "", label: "" } }));
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "افزودن گزینه ناموفق بود.");
    }
  };

  const saveEdit = async (code: string, itemId: string) => {
    if (!token) return;
    const d = editing[itemId];
    if (!d) return;
    try {
      await catalogService.updateBaseListItem(
        code,
        itemId,
        {
          value: d.value,
          label: d.label,
          sortOrder: Number(d.sortOrder) || 0,
          isActive: d.isActive,
        },
        token
      );
      setEditing((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ذخیره ناموفق بود.");
    }
  };

  const removeItem = async (code: string, itemId: string) => {
    if (!token) return;
    if (!confirm("این گزینه حذف شود؟")) return;
    try {
      await catalogService.deleteBaseListItem(code, itemId, token);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "حذف ناموفق بود.");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="surface rounded-3xl p-6">
          <h1 className="text-2xl font-bold">اطلاعات پایه</h1>
          <p className="mt-1 text-sm text-muted">
            مدیریت منوهای کشویی، کمبوباکس‌ها و مقادیر اولیه‌ی سامانه. این مقادیر در سراسر پلتفرم برای فیلدهای انتخابی استفاده می‌شوند.
          </p>
        </section>

        {ready && !isAuthenticated ? (
          <section className="surface rounded-3xl p-6">
            <FormError message="برای مدیریت اطلاعات پایه ابتدا با حساب ادمین وارد شوید." />
          </section>
        ) : null}

        {error ? <FormError message={error} /> : null}
        {msg ? <FormSuccess message={msg} /> : null}

        {isAuthenticated ? (
          <>
            <section className="surface rounded-3xl p-6">
              <h2 className="text-lg font-bold">ایجاد لیست جدید</h2>
              <div className="mt-4 grid gap-3 md:grid-cols-[1fr_2fr_auto] md:items-end">
                <div className="field">
                  <label className="field-label">کد (لاتینی)</label>
                  <input
                    className="input-base"
                    dir="ltr"
                    placeholder="مثلاً product_unit"
                    value={newList.code}
                    onChange={(e) => setNewList((p) => ({ ...p, code: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label className="field-label">عنوان نمایشی</label>
                  <input
                    className="input-base"
                    placeholder="مثلاً واحد محصول"
                    value={newList.label}
                    onChange={(e) => setNewList((p) => ({ ...p, label: e.target.value }))}
                  />
                </div>
                <button className="btn-primary" onClick={createList}>ایجاد لیست</button>
              </div>
            </section>

            {loading ? (
              <section className="surface rounded-3xl p-6 text-muted">در حال بارگذاری…</section>
            ) : lists.length === 0 ? (
              <section className="surface rounded-3xl p-6 text-muted">هنوز لیست پایه‌ای تعریف نشده است.</section>
            ) : (
              lists.map((list) => (
                <section key={list.id} className="surface rounded-3xl p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold">{list.label}</h3>
                      <code className="text-xs text-muted" dir="ltr">{list.code}</code>
                    </div>
                    <span className={`text-xs ${list.isActive ? "text-[var(--color-success)]" : "text-[var(--color-muted-text)]"}`}>
                      {list.isActive ? "فعال" : "غیرفعال"}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {list.items.length === 0 ? (
                      <p className="text-sm text-muted">گزینه‌ای وجود ندارد.</p>
                    ) : (
                      list.items.map((item) => {
                        const ed = editing[item.id];
                        return (
                          <div key={item.id} className="grid grid-cols-1 items-center gap-2 rounded-2xl border border-[var(--color-border)] p-3 md:grid-cols-[2fr_2fr_5rem_5rem_auto]">
                            {ed ? (
                              <>
                                <input
                                  className="input-base text-sm"
                                  dir="ltr"
                                  value={ed.value}
                                  onChange={(e) => setEditing((p) => ({ ...p, [item.id]: { ...p[item.id], value: e.target.value } }))}
                                />
                                <input
                                  className="input-base text-sm"
                                  value={ed.label}
                                  onChange={(e) => setEditing((p) => ({ ...p, [item.id]: { ...p[item.id], label: e.target.value } }))}
                                />
                                <input
                                  className="input-base text-sm"
                                  dir="ltr"
                                  inputMode="numeric"
                                  value={ed.sortOrder}
                                  onChange={(e) => setEditing((p) => ({ ...p, [item.id]: { ...p[item.id], sortOrder: e.target.value } }))}
                                />
                                <button
                                  type="button"
                                  className="btn-ghost text-xs"
                                  onClick={() =>
                                    setEditing((p) => ({ ...p, [item.id]: { ...p[item.id], isActive: !p[item.id].isActive } }))
                                  }
                                >
                                  {ed.isActive ? "فعال" : "غیرفعال"}
                                </button>
                                <div className="flex gap-2">
                                  <button className="btn-secondary text-xs" onClick={() => saveEdit(list.code, item.id)}>ذخیره</button>
                                  <button className="btn-ghost text-xs" onClick={() => setEditing((p) => { const n = { ...p }; delete n[item.id]; return n; })}>لغو</button>
                                </div>
                              </>
                            ) : (
                              <>
                                <span className="truncate text-sm" dir="ltr">{item.value}</span>
                                <span className="truncate text-sm">{item.label}</span>
                                <span className="text-xs text-muted" dir="ltr">{item.sortOrder}</span>
                                <span className={`text-xs ${item.isActive ? "text-[var(--color-success)]" : "text-[var(--color-muted-text)]"}`}>
                                  {item.isActive ? "فعال" : "غیرفعال"}
                                </span>
                                <div className="flex gap-2">
                                  <button
                                    className="btn-ghost text-xs"
                                    onClick={() =>
                                      setEditing((p) => ({
                                        ...p,
                                        [item.id]: { value: item.value, label: item.label, sortOrder: String(item.sortOrder), isActive: item.isActive },
                                      }))
                                    }
                                  >
                                    ویرایش
                                  </button>
                                  <button className="btn-ghost text-xs text-[var(--color-error)]" onClick={() => removeItem(list.code, item.id)}>
                                    حذف
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 rounded-2xl border border-dashed border-[var(--color-border)] p-3 md:grid-cols-[2fr_2fr_auto] md:items-end">
                    <div className="field">
                      <label className="field-label">مقدار (value)</label>
                      <input
                        className="input-base text-sm"
                        dir="ltr"
                        placeholder="مثلاً gram"
                        value={addItem[list.code]?.value ?? ""}
                        onChange={(e) => setAddItem((p) => ({ ...p, [list.code]: { value: e.target.value, label: p[list.code]?.label ?? "" } }))}
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">برچسب نمایشی</label>
                      <input
                        className="input-base text-sm"
                        placeholder="مثلاً گرم"
                        value={addItem[list.code]?.label ?? ""}
                        onChange={(e) => setAddItem((p) => ({ ...p, [list.code]: { value: p[list.code]?.value ?? "", label: e.target.value } }))}
                      />
                    </div>
                    <button className="btn-secondary text-sm" onClick={() => submitAdd(list.code)}>افزودن گزینه</button>
                  </div>
                </section>
              ))
            )}
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
