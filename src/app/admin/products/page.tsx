"use client";

import { AppShell } from "@/layouts/AppShell";
import { ProductManager } from "@/features/catalog/ProductManager";

export default function AdminProductsPage() {
  return (
    <AppShell>
      <ProductManager scope="tenant" allowCommission />
    </AppShell>
  );
}
