"use client";

import { useCallback, useEffect, useState } from "react";
import { AnalyticsWidget, DataTable, DashboardCard } from "@/components/data/DataWidgets";
import { catalogService } from "@/services/catalog-service";
import { vendorService, type StoreListRow } from "@/services/vendor-service";
import { adminService, type OrderStatusRow } from "@/services/admin-service";
import { useAuthStore } from "@/store/auth-store";
import { formatToman, toPersianDigits } from "@/utils/persian";

export function VendorBrandCockpit() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [loaded, setLoaded] = useState(false);
  const [stats, setStats] = useState({
    orders: 0,
    revenue: 0,
    products: 0,
    stores: 0,
    lowStock: 0,
    recentOrders: [] as OrderStatusRow[],
  });

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [stores, orders] = await Promise.all([
        vendorService.ownedStores(token).catch(() => [] as StoreListRow[]),
        adminService.vendorOrders(token).catch(() => [] as OrderStatusRow[]),
      ]);
      const firstStore = stores[0]?.store.id;
      const products = firstStore
        ? await catalogService.listProducts(firstStore, token).catch(() => [])
        : [];

      const flat = products.map((r) => ({
        id: r.product.id,
        title: r.product.title,
        stockQty: r.stockQty,
      }));

      setStats({
        orders: orders.length,
        revenue: orders.reduce((acc, o) => acc + Number(o.order.totalAmount || 0), 0),
        products: products.length,
        stores: stores.length,
        lowStock: flat.filter((p) => p.stockQty <= 3).length,
        recentOrders: orders.slice(0, 6),
      });
      setLoaded(true);
    } catch {
      setLoaded(false);
    }
  }, [token]);

  useEffect(() => {
    if (ready && isAuthenticated) load();
  }, [ready, isAuthenticated, load]);

  return (
    <div className="space-y-5">
      <section className="surface rounded-3xl p-6">
        <p className="text-xs uppercase tracking-[0.08em] text-muted">Vendor Performance Cockpit</p>
        <h2 className="mt-2 text-3xl font-bold">Brand Revenue & Growth Studio</h2>
        <p className="mt-2 text-sm text-muted">پایش سفارش، موجودی، مشتری و تنظیمات فروشگاه شما.</p>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="مجموع فروش"
          value={loaded ? formatToman(stats.revenue) : "—"}
          hint={`${loaded ? toPersianDigits(stats.orders) : "—"} سفارش`}
        />
        <DashboardCard title="فروشگاه‌ها" value={loaded ? toPersianDigits(stats.stores) : "—"} hint="فروشگاه‌های شما" />
        <DashboardCard title="محصولات" value={loaded ? toPersianDigits(stats.products) : "—"} hint="محصولات فروشگاه اول" />
        <DashboardCard title="موجودی بحرانی" value={loaded ? toPersianDigits(stats.lowStock) : "—"} hint="۳ عدد یا کمتر" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AnalyticsWidget
          title="روند سفارش‌های اخیر"
          data={stats.recentOrders.map((_, i) => (i + 1) * 3)}
        />
        <div className="surface overflow-x-auto rounded-3xl p-4">
          <h3 className="mb-3 text-sm font-semibold">آخرین سفارشات</h3>
          <DataTable
            columns={["سفارش", "فروشگاه", "مبلغ", "وضعیت"]}
            rows={stats.recentOrders.map((o) => [
              o.order.orderNo,
              o.storeName,
              formatToman(o.order.totalAmount),
              o.order.status,
            ])}
          />
        </div>
      </div>

      <div className="surface rounded-3xl p-4">
        <h3 className="mb-3 text-sm font-semibold">دسترسی سریع</h3>
        <div className="flex flex-wrap gap-2">
          {[
            { href: "/vendor/products", label: "مدیریت محصولات" },
            { href: "/vendor/orders", label: "سفارشات" },
            { href: "/vendor/customers", label: "مشتریان" },
            { href: "/vendor/store", label: "فروشگاه من" },
            { href: "/vendor/store-design", label: "طراحی فروشگاه" },
          ].map((l) => (
            <a key={l.href} href={l.href} className="btn-ghost text-xs">
              {l.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
