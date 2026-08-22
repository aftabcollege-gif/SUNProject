"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { catalogService } from "@/services/catalog-service";
import { authService } from "@/services/auth-service";
import { useAuthStore } from "@/store/auth-store";

type MenuLink = { href: string; label: string };

const DEFAULT_ADMIN: MenuLink[] = [
  { href: "/admin/dashboard", label: "داشبورد ادمین" },
  { href: "/admin/vendors", label: "مدیریت فروشندگان" },
  { href: "/admin/stores", label: "مدیریت فروشگاه‌ها" },
  { href: "/admin/products", label: "مدیریت محصولات" },
  { href: "/admin/orders", label: "مدیریت سفارشات" },
  { href: "/admin/customers", label: "مدیریت مشتریان" },
  { href: "/admin/crm", label: "CRM" },
  { href: "/admin/commission", label: "کمیسیون" },
  { href: "/admin/analytics", label: "تحلیل" },
  { href: "/admin/payment", label: "پرداخت" },
  { href: "/admin/base-info", label: "اطلاعات پایه" },
  { href: "/admin/themes", label: "مدیریت تم" },
  { href: "/admin/ai-control", label: "AI Control" },
  { href: "/admin/audit", label: "گزارش ممیزی" },
  { href: "/admin/settings", label: "تنظیمات سامانه" },
];

const DEFAULT_VENDOR: MenuLink[] = [
  { href: "/vendor/dashboard", label: "داشبورد فروشنده" },
  { href: "/vendor/products", label: "مدیریت محصولات" },
  { href: "/vendor/orders", label: "مدیریت سفارشات" },
  { href: "/vendor/customers", label: "مشتریان" },
  { href: "/vendor/store", label: "فروشگاه و پروفایل" },
  { href: "/vendor/analytics", label: "تحلیل فروش" },
  { href: "/vendor/store-design", label: "طراحی فروشگاه" },
  { href: "/vendor/ai-assistant", label: "دستیار AI" },
];

const DEFAULT_CUSTOMER: MenuLink[] = [
  { href: "/profile", label: "پروفایل و سفارش‌ها" },
  { href: "/cart", label: "سبد خرید" },
];

export function Sidebar() {
  const { accessToken, isAuthenticated, ready } = useAuthStore();
  const [roles, setRoles] = useState<string[]>([]);
  const [custom, setCustom] = useState<{ admin?: MenuLink[]; vendor?: MenuLink[]; customer?: MenuLink[] }>({});

  useEffect(() => {
    if (!ready || !isAuthenticated || !accessToken) return;
    let active = true;

    authService
      .me(accessToken)
      .then((me) => {
        if (!active) return;
        setRoles(me.roles ?? []);
      })
      .catch(() => {
        if (active) setRoles([]);
      });

    catalogService
      .baseLists(accessToken)
      .then((lists) => {
        if (!active) return;
        const pick = (code: string): MenuLink[] | undefined => {
          const list = lists.find((l) => l.code === code && l.isActive);
          if (!list) return undefined;
          const items = list.items
            .filter((i) => i.isActive)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((i) => ({ href: String(i.value), label: String(i.label) }));
          return items.length ? items : undefined;
        };
        setCustom({
          admin: pick("portal_menu_admin"),
          vendor: pick("portal_menu_vendor"),
          customer: pick("portal_menu_customer"),
        });
      })
      .catch(() => {
        if (active) setCustom({});
      });

    return () => {
      active = false;
    };
  }, [ready, isAuthenticated, accessToken]);

  const isAdmin = roles.some((r) => r === "admin" || r === "super_admin") || roles.length === 0;
  const isVendor = roles.some((r) => r === "vendor" || r === "staff") || roles.length === 0;

  const adminLinks = custom.admin ?? DEFAULT_ADMIN;
  const vendorLinks = custom.vendor ?? DEFAULT_VENDOR;
  const customerLinks = custom.customer ?? DEFAULT_CUSTOMER;

  return (
    <aside className="surface hidden h-[calc(100vh-8rem)] min-w-72 flex-col overflow-auto rounded-3xl p-4 lg:flex">
      <h2 className="mb-3 text-sm font-semibold text-muted">ناوبری Enterprise</h2>

      {isAdmin ? (
        <>
          <p className="mb-1 text-xs uppercase tracking-wider text-muted">پورتال ادمین</p>
          <ul className="space-y-1">
            {adminLinks.map((item) => (
              <li key={item.href}>
                <Link className="block rounded-xl px-3 py-2 text-sm transition hover:bg-[var(--color-primary)]/10" href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {isVendor ? (
        <>
          <p className="mb-1 mt-4 text-xs uppercase tracking-wider text-muted">پورتال فروشنده</p>
          <ul className="space-y-1">
            {vendorLinks.map((item) => (
              <li key={item.href}>
                <Link className="block rounded-xl px-3 py-2 text-sm transition hover:bg-[var(--color-primary)]/10" href={item.href}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {isAdmin || isVendor ? null : (
        <p className="mb-1 text-xs uppercase tracking-wider text-muted">حساب مشتری</p>
      )}
      <ul className="space-y-1">
        {customerLinks.map((item) => (
          <li key={item.href}>
            <Link className="block rounded-xl px-3 py-2 text-sm transition hover:bg-[var(--color-primary)]/10" href={item.href}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
