"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/layouts/AppShell";
import { AnalyticsWidget, DashboardCard } from "@/components/data/DataWidgets";
import { adminService, type OrderStatusRow } from "@/services/admin-service";
import { catalogService, type ProductWithStore } from "@/services/catalog-service";
import { vendorService } from "@/services/vendor-service";
import { useAuthStore } from "@/store/auth-store";
import { formatToman, toPersianDigits } from "@/utils/persian";

export default function AdminAnalyticsPage() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [stats, setStats] = useState<{
    orders: number;
    total: number;
    avg: number;
    products: number;
    stores: number;
    vendors: number;
    statusSeries: number[];
    topProducts: Array<{ title: string; price: string }>;
  }>({
    orders: 0,
    total: 0,
    avg: 0,
    products: 0,
    stores: 0,
    vendors: 0,
    statusSeries: [0, 0, 0, 0, 0, 0],
    topProducts: [],
  });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [orders, products, stores, vendors] = await Promise.all([
        adminService.orders(token).catch(() => [] as OrderStatusRow[]),
        catalogService.listAllProducts(token).catch(() => [] as ProductWithStore[]),
        vendorService.allStores(token).catch(() => []),
        vendorService.listVendors(token).catch(() => []),
      ]);
      const total = orders.reduce((acc, o) => acc + Number(o.order.totalAmount || 0), 0);
      const statusOrder = ["created", "confirmed", "processing", "shipping", "completed", "cancelled"];
      setStats({
        orders: orders.length,
        total,
        avg: orders.length ? Math.round(total / orders.length) : 0,
        products: products.length,
        stores: stores.length,
        vendors: vendors.length,
        statusSeries: statusOrder.map((s) => orders.filter((o) => o.order.status === s).length),
        topProducts: products.slice(0, 8).map((p) => ({ title: p.product.title, price: p.product.basePrice })),
      });
      setLoaded(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت آمار");
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  return (
    <AppShell>
      <section className="surface rounded-3xl p-5">
        <h2 className="text-2xl font-bold">تحلیل پلتفرم</h2>
        <p className="text-sm text-muted">شاخص‌های فروش، محصولات و سفارشات</p>
      </section>

      {error ? <p className="text-sm text-[var(--color-error)]">{error}</p> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardCard title="مجموع فروش" value={loaded ? formatToman(stats.total) : "—"} hint={`${loaded ? toPersianDigits(stats.orders) : "—"} سفارش`} />
        <DashboardCard title="میانگین مبلغ سفارش" value={loaded ? formatToman(stats.avg) : "—"} hint="تومان" />
        <DashboardCard title="محصولات" value={loaded ? toPersianDigits(stats.products) : "—"} hint="کل کاتالوگ" />
        <DashboardCard title="فروشندگان / فروشگاه‌ها" value={loaded ? `${toPersianDigits(stats.vendors)} / ${toPersianDigits(stats.stores)}` : "—"} hint="فروشنده / فروشگاه" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AnalyticsWidget title="سفارش‌ها بر اساس وضعیت" data={stats.statusSeries} />
        <section className="surface rounded-3xl p-4">
          <h3 className="mb-3 text-sm font-semibold">محصولات برتر (قیمت)</h3>
          <ul className="space-y-2">
            {stats.topProducts.map((p) => (
              <li key={p.title} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate">{p.title}</span>
                <span className="shrink-0 text-xs text-muted" dir="ltr">{formatToman(p.price)}</span>
              </li>
            ))}
            {stats.topProducts.length === 0 ? <li className="text-sm text-muted">محصولی ثبت نشده است.</li> : null}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}
