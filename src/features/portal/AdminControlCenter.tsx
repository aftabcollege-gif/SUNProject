"use client";

import { useCallback, useEffect, useState } from "react";
import { AnalyticsWidget, DataTable, DashboardCard } from "@/components/data/DataWidgets";
import { vendorService } from "@/services/vendor-service";
import { catalogService, type ProductWithStore } from "@/services/catalog-service";
import { adminService, type OrderStatusRow } from "@/services/admin-service";
import { useAuthStore } from "@/store/auth-store";
import { formatToman, toPersianDigits } from "@/utils/persian";

export function AdminControlCenter() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const token = accessToken ?? "";

  const [stats, setStats] = useState({
    vendors: 0,
    stores: 0,
    products: 0,
    orders: 0,
    revenue: 0,
    ordersByStatus: [] as Array<{ label: string; count: number }>,
    recentOrders: [] as OrderStatusRow[],
  });
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const [vendors, stores, products, orders] = await Promise.all([
        vendorService.listVendors(token).catch(() => []),
        vendorService.allStores(token).catch(() => []),
        catalogService.listAllProducts(token).catch(() => [] as ProductWithStore[]),
        adminService.orders(token).catch(() => [] as OrderStatusRow[]),
      ]);
      const statuses = ["created", "confirmed", "processing", "shipping", "completed", "cancelled"];
      const ordersByStatus = statuses.map((s) => ({
        label: s,
        count: orders.filter((o) => o.order.status === s).length,
      }));
      setStats({
        vendors: vendors.length,
        stores: stores.length,
        products: products.length,
        orders: orders.length,
        revenue: orders.reduce((acc, o) => acc + Number(o.order.totalAmount || 0), 0),
        ordersByStatus,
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
        <p className="text-xs uppercase tracking-[0.08em] text-muted">Enterprise Control Center</p>
        <h2 className="mt-2 text-3xl font-bold">SUN Admin Command Bridge</h2>
        <p className="mt-2 text-sm text-muted">نظارت لحظه‌ای بر فروشندگان، سفارشات، محصولات و ریسک‌های عملیاتی.</p>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardCard title="فروشندگان" value={loaded ? toPersianDigits(stats.vendors) : "—"} hint="فروشنده ثبت‌شده" />
        <DashboardCard title="فروشگاه‌ها" value={loaded ? toPersianDigits(stats.stores) : "—"} hint="فروشگاه فعال پلتفرم" />
        <DashboardCard title="محصولات" value={loaded ? toPersianDigits(stats.products) : "—"} hint="کل محصولات پلتفرم" />
        <DashboardCard
          title="مجموع فروش"
          value={loaded ? formatToman(stats.revenue) : "—"}
          hint={`${loaded ? toPersianDigits(stats.orders) : "—"} سفارش`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AnalyticsWidget
          title="توزیع سفارشات بر اساس وضعیت"
          data={stats.ordersByStatus.map((s) => s.count)}
        />
        <div className="surface rounded-3xl p-4">
          <h3 className="mb-3 text-sm font-semibold">وضعیت سفارشات</h3>
          <ol className="space-y-2">
            {stats.ordersByStatus.map((s) => (
              <li key={s.label} className="flex items-center justify-between text-sm">
                <span>{s.label}</span>
                <span className="font-bold">{toPersianDigits(s.count)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="surface overflow-x-auto rounded-3xl p-4">
        <h3 className="mb-3 text-sm font-semibold">آخرین سفارشات</h3>
        <DataTable
          columns={["سفارش", "فروشگاه", "مشتری", "مبلغ", "وضعیت"]}
          rows={stats.recentOrders.map((o) => [
            o.order.orderNo,
            o.storeName,
            o.customerName,
            formatToman(o.order.totalAmount),
            o.order.status,
          ])}
        />
      </div>

      <div className="surface rounded-3xl p-4">
        <h3 className="mb-3 text-sm font-semibold">دسترسی سریع</h3>
        <div className="flex flex-wrap gap-2">
          {[
            { href: "/admin/vendors", label: "مدیریت فروشندگان" },
            { href: "/admin/stores", label: "مدیریت فروشگاه‌ها" },
            { href: "/admin/products", label: "مدیریت محصولات" },
            { href: "/admin/orders", label: "سفارشات" },
            { href: "/admin/customers", label: "مشتریان" },
            { href: "/admin/commission", label: "کمیسیون" },
            { href: "/admin/base-info", label: "اطلاعات پایه" },
            { href: "/admin/settings", label: "تنظیمات" },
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
