"use client";

import { useCallback, useEffect, useState } from "react";
import { catalogService, type BaseList } from "@/services/catalog-service";
import { adminService, type BrandRow, type CategoryRow } from "@/services/admin-service";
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

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [newCat, setNewCat] = useState({ name: "", slug: "" });
  const [newBrand, setNewBrand] = useState({ name: "", slug: "" });
  const [catEdit, setCatEdit] = useState<Record<string, string>>({});
  const [brandEdit, setBrandEdit] = useState<Record<string, string>>({});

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

  const loadCatalogInfo = useCallback(async () => {
    if (!token) return;
    try {
      const [cats, brs] = await Promise.all([adminService.categories(token), adminService.brands(token)]);
      setCategories(cats);
      setBrands(brs);
    } catch {
      // secondary panel — ignore
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) loadCatalogInfo();
  }, [ready, isAuthenticated, loadCatalogInfo]);

  const createCategory = async () => {
    if (!token) return;
    const slug = sanitizeSlug(newCat.slug) || sanitizeSlug(newCat.name).replace(/[^a-z0-9-]/g, "") || `cat-${Date.now()}`;
    if (newCat.name.trim().length < 2) {
      setError("نام دسته‌بندی را وارد کنید.");
      return;
    }
    try {
      await adminService.createCategory({ name: newCat.name.trim(), slug }, token);
      setNewCat({ name: "", slug: "" });
      flash("دسته‌بندی ایجاد شد.");
      await loadCatalogInfo();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ایجاد دسته‌بندی ناموفق بود.");
    }
  };

  const saveCategory = async (id: string) => {
    if (!token) return;
    const name = catEdit[id];
    if (!name || name.trim().length < 2) return;
    try {
      await adminService.updateCategory(id, { name: name.trim() }, token);
      setCatEdit((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      flash("دسته‌بندی ویرایش شد.");
      await loadCatalogInfo();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ویرایش ناموفق بود.");
    }
  };

  const removeCategory = async (id: string) => {
    if (!token) return;
    if (!confirm("این دسته‌بندی حذف شود؟ محصولات متصل بدون دسته خواهند ماند.")) return;
    try {
      await adminService.deleteCategory(id, token);
      flash("دسته‌بندی حذف شد.");
      await loadCatalogInfo();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "حذف ناموفق بود.");
    }
  };

  const createBrand = async () => {
    if (!token) return;
    const slug = sanitizeSlug(newBrand.slug) || sanitizeSlug(newBrand.name).replace(/[^a-z0-9-]/g, "") || `brand-${Date.now()}`;
    if (newBrand.name.trim().length < 2) {
      setError("نام برند را وارد کنید.");
      return;
    }
    try {
      await adminService.createBrand({ name: newBrand.name.trim(), slug }, token);
      setNewBrand({ name: "", slug: "" });
      flash("برند ایجاد شد.");
      await loadCatalogInfo();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ایجاد برند ناموفق بود.");
    }
  };

  const saveBrand = async (id: string) => {
    if (!token) return;
    const name = brandEdit[id];
    if (!name || name.trim().length < 2) return;
    try {
      await adminService.updateBrand(id, { name: name.trim() }, token);
      setBrandEdit((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      flash("برند ویرایش شد.");
      await loadCatalogInfo();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ویرایش ناموفق بود.");
    }
  };

  const removeBrand = async (id: string) => {
    if (!token) return;
    if (!confirm("این برند حذف شود؟")) return;
    try {
      await adminService.deleteBrand(id, token);
      flash("برند حذف شد.");
      await loadCatalogInfo();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "حذف ناموفق بود.");
    }
  };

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

            {isAuthenticated ? (
              <>
                <section className="surface rounded-3xl p-6">
                  <h2 className="text-lg font-bold">دسته‌بندی محصولات</h2>
                  <p className="mt-1 text-sm text-muted">
                    این دسته‌ها در فرم محصول (کمبوباکس «دسته‌بندی») استفاده می‌شوند.
                  </p>
                  <div className="mt-4 grid gap-3 md:grid-cols-[2fr_2fr_auto] md:items-end">
                    <div className="field">
                      <label className="field-label">نام دسته</label>
                      <input
                        className="input-base"
                        placeholder="مثلاً شمع و رایحه"
                        value={newCat.name}
                        onChange={(e) => setNewCat((p) => ({ ...p, name: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">شناسه (slug)</label>
                      <input
                        className="input-base"
                        dir="ltr"
                        placeholder="candles"
                        value={newCat.slug}
                        onChange={(e) => setNewCat((p) => ({ ...p, slug: e.target.value }))}
                      />
                    </div>
                    <button className="btn-secondary" onClick={createCategory}>افزودن دسته</button>
                  </div>

                  <div className="mt-4 space-y-2">
                    {categories.length === 0 ? (
                      <p className="text-sm text-muted">دسته‌ای تعریف نشده است.</p>
                    ) : (
                      categories.map((c) => (
                        <div key={c.id} className="grid grid-cols-1 items-center gap-2 rounded-2xl border border-[var(--color-border)] p-3 md:grid-cols-[2fr_2fr_auto]">
                          <input
                            className="input-base text-sm"
                            value={catEdit[c.id] ?? c.name}
                            onChange={(e) => setCatEdit((p) => ({ ...p, [c.id]: e.target.value }))}
                          />
                          <code className="text-xs text-muted" dir="ltr">{c.slug}</code>
                          <div className="flex justify-end gap-2">
                            {catEdit[c.id] !== undefined ? (
                              <button className="btn-secondary text-xs" onClick={() => saveCategory(c.id)}>ذخیره</button>
                            ) : null}
                            <button className="btn-ghost text-xs text-[var(--color-error)]" onClick={() => removeCategory(c.id)}>حذف</button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="surface rounded-3xl p-6">
                  <h2 className="text-lg font-bold">برندهای محصول</h2>
                  <div className="mt-4 grid gap-3 md:grid-cols-[2fr_2fr_auto] md:items-end">
                    <div className="field">
                      <label className="field-label">نام برند</label>
                      <input
                        className="input-base"
                        placeholder="مثلاً SUN"
                        value={newBrand.name}
                        onChange={(e) => setNewBrand((p) => ({ ...p, name: e.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label className="field-label">شناسه (slug)</label>
                      <input
                        className="input-base"
                        dir="ltr"
                        placeholder="sun"
                        value={newBrand.slug}
                        onChange={(e) => setNewBrand((p) => ({ ...p, slug: e.target.value }))}
                      />
                    </div>
                    <button className="btn-secondary" onClick={createBrand}>افزودن برند</button>
                  </div>

                  <div className="mt-4 space-y-2">
                    {brands.length === 0 ? (
                      <p className="text-sm text-muted">برندی تعریف نشده است.</p>
                    ) : (
                      brands.map((b) => (
                        <div key={b.id} className="grid grid-cols-1 items-center gap-2 rounded-2xl border border-[var(--color-border)] p-3 md:grid-cols-[2fr_2fr_auto]">
                          <input
                            className="input-base text-sm"
                            value={brandEdit[b.id] ?? b.name}
                            onChange={(e) => setBrandEdit((p) => ({ ...p, [b.id]: e.target.value }))}
                          />
                          <code className="text-xs text-muted" dir="ltr">{b.slug}</code>
                          <div className="flex justify-end gap-2">
                            {brandEdit[b.id] !== undefined ? (
                              <button className="btn-secondary text-xs" onClick={() => saveBrand(b.id)}>ذخیره</button>
                            ) : null}
                            <button className="btn-ghost text-xs text-[var(--color-error)]" onClick={() => removeBrand(b.id)}>حذف</button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="surface rounded-3xl p-6 text-sm text-muted">
                  💡 مقادیر کلیدی سامانه (پول، کمیسیون پیش‌فرض، تم) از منوی{" "}
                  <a href="/admin/settings" className="font-semibold underline">«تنظیمات سامانه»</a> قابل تغییر است.
                </section>
              </>
            ) : null}
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
