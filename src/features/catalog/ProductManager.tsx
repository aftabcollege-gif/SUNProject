"use client";

import { useCallback, useEffect, useState } from "react";
import {
  catalogService,
  type ProductRow,
  type StoreListRow,
} from "@/services/catalog-service";
import { ApiClientError } from "@/services/api-client";
import { useAuthStore } from "@/store/auth-store";
import { formatToman } from "@/utils/persian";
import { ProductDialog } from "@/features/catalog/ProductDialog";
import { FormError } from "@/components/forms/Form";

type FlatProduct = {
  id: string;
  title: string;
  description: string;
  status: string;
  basePrice: string;
  discountPercent: string;
  imageUrl: string | null;
  commissionType: "percent" | "fixed";
  commissionValue: string;
  storeName: string;
  storeId: string;
  variantId: string;
  stockQty: number;
};

function statusLabel(s: string) {
  return s === "published" ? "منتشرشده" : s === "draft" ? "پیش‌نویس" : s === "archived" ? "بایگانی‌شده" : s;
}

function commissionText(p: FlatProduct) {
  const v = Number(p.commissionValue) || 0;
  if (v === 0) return "بدون کمیسیون";
  return p.commissionType === "percent" ? `٪${v}` : `${formatToman(v)} ت`;
}

export function ProductManager({
  scope,
  allowCommission,
}: {
  scope: "store" | "tenant";
  allowCommission: boolean;
}) {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<FlatProduct[]>([]);
  const [stores, setStores] = useState<StoreListRow[]>([]);
  const [activeStoreId, setActiveStoreId] = useState<string>("");
  const [stockEdits, setStockEdits] = useState<Record<string, string>>({});
  const [savingStock, setSavingStock] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ open: boolean; mode: "create" | "edit"; product: ProductRow | null }>({
    open: false,
    mode: "create",
    product: null,
  });

  const token = accessToken ?? "";

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      if (scope === "store") {
        const myStores = await catalogService.myStores(token);
        setStores(myStores);
        const first = myStores[0]?.store.id ?? "";
        if (first) {
          setActiveStoreId((prev) => prev || first);
          const rows = await catalogService.listProducts(first, token);
          setItems(flattenStore(rows));
        } else {
          setItems([]);
        }
      } else {
        const [allStores, allProducts] = await Promise.all([
          catalogService.allStores(token).catch(() => [] as StoreListRow[]),
          catalogService.listAllProducts(token),
        ]);
        setStores(allStores);
        setActiveStoreId((prev) => prev || allStores[0]?.store.id || "");
        setItems(flattenTenant(allProducts));
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت محصولات ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, [scope, token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  const reloadStore = async (storeId: string) => {
    if (!token) return;
    setActiveStoreId(storeId);
    try {
      const rows = await catalogService.listProducts(storeId, token);
      setItems(flattenStore(rows));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "دریافت محصولات ناموفق بود.");
    }
  };

  const onDelete = async (id: string) => {
    if (!token) return;
    if (!confirm("این محصول حذف شود؟ (حذف نرم)")) return;
    try {
      await catalogService.deleteProduct(id, token);
      setItems((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "حذف ناموفق بود.");
    }
  };

  const saveStock = async (item: FlatProduct) => {
    if (!token) return;
    const raw = stockEdits[item.id];
    if (raw === undefined) return;
    const target = Number(raw);
    if (!Number.isFinite(target) || target < 0) {
      setError("موجودی باید عدد صحیح نامنفی باشد.");
      return;
    }
    const delta = target - item.stockQty;
    if (delta === 0) return;
    setSavingStock(item.id);
    setError(null);
    try {
      await catalogService.adjustInventory(
        {
          variantId: item.variantId,
          movementType: delta > 0 ? "in" : "out",
          quantity: Math.abs(delta),
          reason: "به‌روزرسانی موجودی از پنل مدیریت محصول",
        },
        token
      );
      setItems((prev) => prev.map((p) => (p.id === item.id ? { ...p, stockQty: target } : p)));
      setStockEdits((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "به‌روزرسانی موجودی ناموفق بود.");
    } finally {
      setSavingStock(null);
    }
  };

  if (ready && !isAuthenticated) {
    return (
      <section className="surface rounded-3xl p-6">
        <FormError message="برای مدیریت محصولات ابتدا وارد شوید (حساب با نقش فروشنده/ادمین)." />
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {error ? <FormError message={error} /> : null}

      <section className="surface flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div>
          <h2 className="text-2xl font-bold">
            {scope === "store" ? "مدیریت محصولات فروشنده" : "مدیریت محصولات (کل پلتفرم)"}
          </h2>
          <p className="text-sm text-muted">افزودن، ویرایش متن/قیمت/تصویر، حذف و مدیریت کمیسیون</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {scope === "store" && stores.length > 1 ? (
            <select
              className="input-base max-w-[12rem]"
              value={activeStoreId}
              onChange={(e) => reloadStore(e.target.value)}
            >
              {stores.map((s) => (
                <option key={s.store.id} value={s.store.id}>
                  {s.store.name}
                </option>
              ))}
            </select>
          ) : null}
          <button
            className="btn-primary"
            onClick={() => setDialog({ open: true, mode: "create", product: null })}
            disabled={scope === "store" ? stores.length === 0 : stores.length === 0}
          >
            + افزودن محصول
          </button>
        </div>
      </section>

      {scope === "store" && stores.length === 0 && !loading ? (
        <section className="surface rounded-3xl p-6">
          <FormError message="هنوز فروشگاهی برای فروشنده‌ی شما ثبت نشده است. ابتدا یک فروشگاه بسازید." />
        </section>
      ) : null}

      {scope === "tenant" ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>افزودن محصول به فروشگاه:</span>
          <select
            className="input-base max-w-[14rem]"
            value={activeStoreId}
            onChange={(e) => setActiveStoreId(e.target.value)}
          >
            <option value="">— انتخاب فروشگاه —</option>
            {stores.map((s) => (
              <option key={s.store.id} value={s.store.id}>
                {s.store.name} ({s.legalName})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <section className="surface overflow-auto rounded-3xl">
        <table className="w-full min-w-[44rem] text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-right text-muted">
              <th className="p-3">محصول</th>
              {scope === "tenant" ? <th className="p-3">فروشگاه</th> : null}
              <th className="p-3">قیمت</th>
              <th className="p-3">موجودی</th>
              {allowCommission ? <th className="p-3">کمیسیون</th> : null}
              <th className="p-3">وضعیت</th>
              <th className="p-3 text-left">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={allowCommission ? 7 : 6} className="p-6 text-center text-muted">
                  در حال بارگذاری…
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={allowCommission ? 7 : 6} className="p-6 text-center text-muted">
                  محصولی یافت نشد. روی «افزودن محصول» بزنید.
                </td>
              </tr>
            ) : (
              items.map((p) => (
                <tr key={p.id} className="border-b border-[var(--color-border)] last:border-0">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-background)]">
                        {p.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt={p.title} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-[var(--color-muted-text)]">—</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-medium">{p.title}</div>
                        <div className="truncate text-xs text-muted">{p.description}</div>
                      </div>
                    </div>
                  </td>
                  {scope === "tenant" ? <td className="p-3 align-middle">{p.storeName}</td> : null}
                  <td className="p-3 align-middle" dir="ltr">{formatToman(p.basePrice)}</td>
                  <td className="p-3 align-middle">
                    <div className="flex items-center gap-1.5">
                      <input
                        className="input-base h-8 w-20 px-2 text-right text-xs"
                        dir="ltr"
                        inputMode="numeric"
                        type="number"
                        min={0}
                        value={stockEdits[p.id] ?? String(p.stockQty)}
                        onChange={(e) => setStockEdits((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      />
                      {stockEdits[p.id] !== undefined && Number(stockEdits[p.id]) !== p.stockQty ? (
                        <button
                          className="btn-secondary px-2 py-1 text-xs"
                          disabled={savingStock === p.id}
                          onClick={() => saveStock(p)}
                        >
                          {savingStock === p.id ? "…" : "ذخیره"}
                        </button>
                      ) : null}
                    </div>
                  </td>
                  {allowCommission ? <td className="p-3 align-middle">{commissionText(p)}</td> : null}
                  <td className="p-3 align-middle">{statusLabel(p.status)}</td>
                  <td className="p-3 align-middle">
                    <div className="flex justify-end gap-2">
                      <button
                        className="btn-ghost text-xs"
                        onClick={() => setDialog({ open: true, mode: "edit", product: toProductRow(p) })}
                      >
                        ویرایش
                      </button>
                      <button className="btn-ghost text-xs text-[var(--color-error)]" onClick={() => onDelete(p.id)}>
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      <ProductDialog
        open={dialog.open}
        mode={dialog.mode}
        product={dialog.product}
        storeId={activeStoreId || undefined}
        allowCommission={allowCommission}
        token={token}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
        onSaved={load}
      />
    </div>
  );
}

function flattenStore(
  rows: { product: ProductRow; store: { name: string }; variantId: string; stockQty: number }[]
): FlatProduct[] {
  return rows.map((r) => ({
    id: r.product.id,
    title: r.product.title,
    description: r.product.description,
    status: r.product.status,
    basePrice: r.product.basePrice,
    discountPercent: r.product.discountPercent,
    imageUrl: r.product.imageUrl,
    commissionType: r.product.commissionType,
    commissionValue: r.product.commissionValue,
    storeName: r.store.name,
    storeId: r.product.storeId,
    variantId: r.variantId,
    stockQty: r.stockQty,
  }));
}

function flattenTenant(rows: { product: ProductRow; storeName: string; variantId: string; stockQty: number }[]): FlatProduct[] {
  return rows.map((r) => ({
    id: r.product.id,
    title: r.product.title,
    description: r.product.description,
    status: r.product.status,
    basePrice: r.product.basePrice,
    discountPercent: r.product.discountPercent,
    imageUrl: r.product.imageUrl,
    commissionType: r.product.commissionType,
    commissionValue: r.product.commissionValue,
    storeName: r.storeName,
    storeId: r.product.storeId,
    variantId: r.variantId,
    stockQty: r.stockQty,
  }));
}

function toProductRow(p: FlatProduct): ProductRow {
  return {
    id: p.id,
    tenantId: "",
    storeId: p.storeId,
    categoryId: null,
    title: p.title,
    description: p.description,
    status: p.status as ProductRow["status"],
    basePrice: p.basePrice,
    discountPercent: p.discountPercent,
    imageUrl: p.imageUrl,
    commissionType: p.commissionType,
    commissionValue: p.commissionValue,
  };
}
