"use client";

import { useCallback, useEffect, useState } from "react";
import { catalogService, type ProductWithStore } from "@/services/catalog-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { AppShell } from "@/layouts/AppShell";
import { FormError, FormSuccess } from "@/components/forms/Form";
import { formatToman, toPersianDigits } from "@/utils/persian";

type Editable = Record<string, { commissionType: "percent" | "fixed"; commissionValue: string }>;

export default function AdminCommissionPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [items, setItems] = useState<ProductWithStore[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [edits, setEdits] = useState<Editable>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      setItems(await catalogService.listAllProducts(token));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت محصولات ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  const save = async (p: ProductWithStore["product"]) => {
    if (!token) return;
    const edit = edits[p.id];
    if (!edit) return;
    const value = Number(edit.commissionValue);
    if (!Number.isFinite(value) || value < 0 || (edit.commissionType === "percent" && value > 100)) {
      setError(edit.commissionType === "percent" ? "درصد کمیسیون باید بین ۰ تا ۱۰۰ باشد." : "مقدار کمیسیون نامعتبر است.");
      return;
    }
    setBusyId(p.id);
    setError(null);
    try {
      await catalogService.updateProduct(
        p.id,
        { commissionType: edit.commissionType, commissionValue: value },
        token
      );
      setItems((prev) =>
        prev.map((row) =>
          row.product.id === p.id
            ? {
                ...row,
                product: {
                  ...row.product,
                  commissionType: edit.commissionType,
                  commissionValue: String(value),
                },
              }
            : row
        )
      );
      setEdits((prev) => {
        const next = { ...prev };
        delete next[p.id];
        return next;
      });
      setMsg("کمیسیون محصول ذخیره شد.");
      setTimeout(() => setMsg(null), 2000);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "ذخیره کمیسیون ناموفق بود.");
    } finally {
      setBusyId(null);
    }
  };

  const commissionAmount = (p: ProductWithStore["product"]) => {
    const price = Number(p.basePrice) || 0;
    const value = Number(p.commissionValue) || 0;
    if (value === 0) return 0;
    return p.commissionType === "percent" ? (price * value) / 100 : value;
  };

  const percentCount = items.filter((i) => i.product.commissionType === "percent").length;
  const fixedCount = items.length - percentCount;
  const totalCommission = items.reduce((acc, i) => acc + commissionAmount(i.product), 0);

  return (
    <AppShell>
      <section className="surface rounded-3xl p-5">
        <h2 className="text-2xl font-bold">مدیریت کمیسیون</h2>
        <p className="text-sm text-muted">کمیسیون سایت برای هر محصول — درصدی یا مبلغ ثابت</p>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-[var(--color-border)] p-3">
            <p className="text-xs text-muted">محصولات</p>
            <p className="text-xl font-bold">{toPersianDigits(items.length)}</p>
          </div>
          <div className="rounded-2xl border border-[var(--color-border)] p-3">
            <p className="text-xs text-muted">کمیسیون درصدی</p>
            <p className="text-xl font-bold">{toPersianDigits(percentCount)}</p>
          </div>
          <div className="rounded-2xl border border-[var(--color-border)] p-3">
            <p className="text-xs text-muted">کمیسیون ثابت</p>
            <p className="text-xl font-bold">{toPersianDigits(fixedCount)}</p>
          </div>
          <div className="rounded-2xl border border-[var(--color-border)] p-3">
            <p className="text-xs text-muted">جمع کمیسیون تخمینی</p>
            <p className="text-xl font-bold" dir="ltr">{formatToman(totalCommission)}</p>
          </div>
        </div>
      </section>

      {error ? <FormError message={error} /> : null}
      {msg ? <FormSuccess message={msg} /> : null}

      <section className="surface overflow-x-auto rounded-3xl p-4">
        <table className="w-full min-w-[56rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-right text-muted">
              <th className="p-3">محصول</th>
              <th className="p-3">فروشگاه</th>
              <th className="p-3">قیمت</th>
              <th className="p-3">نوع کمیسیون</th>
              <th className="p-3">مقدار</th>
              <th className="p-3">کمیسیون تخمینی</th>
              <th className="p-3 text-left">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="p-6 text-center text-muted">در حال بارگذاری…</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={7} className="p-6 text-center text-muted">محصولی ثبت نشده است.</td></tr>
            ) : (
              items.map((row) => {
                const p = row.product;
                const edit = edits[p.id];
                const commissionType = edit?.commissionType ?? p.commissionType;
                const commissionValue = edit?.commissionValue ?? p.commissionValue;
                const estimated = commissionAmount({ ...p, commissionType, commissionValue });
                return (
                  <tr key={p.id} className="border-b border-[var(--color-border)] last:border-0">
                    <td className="p-3">
                      <div className="font-medium">{p.title}</div>
                      <div className="text-xs text-muted" dir="ltr">{p.id.slice(0, 8)}</div>
                    </td>
                    <td className="p-3">{row.storeName}</td>
                    <td className="p-3" dir="ltr">{formatToman(p.basePrice)}</td>
                    <td className="p-3">
                      <select
                        className="input-base h-9 px-2 text-xs"
                        value={commissionType}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [p.id]: {
                              commissionType: e.target.value as "percent" | "fixed",
                              commissionValue,
                            },
                          }))
                        }
                      >
                        <option value="percent">درصدی (٪)</option>
                        <option value="fixed">مبلغ ثابت (تومان)</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <input
                        className="input-base h-9 w-24 px-2 text-right text-xs"
                        dir="ltr"
                        type="number"
                        min={0}
                        value={commissionValue}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [p.id]: {
                              commissionType: p.commissionType,
                              commissionValue: e.target.value,
                            },
                          }))
                        }
                      />
                    </td>
                    <td className="p-3" dir="ltr">{formatToman(estimated)}</td>
                    <td className="p-3">
                      <div className="flex justify-end">
                        {edit ? (
                          <button
                            className="btn-secondary px-3 py-1 text-xs"
                            disabled={busyId === p.id}
                            onClick={() => save(p)}
                          >
                            {busyId === p.id ? "…" : "ذخیره"}
                          </button>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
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
