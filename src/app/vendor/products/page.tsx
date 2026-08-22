import { AppShell } from "@/layouts/AppShell";
import { ProductManager } from "@/features/catalog/ProductManager";

export default function VendorProductsPage() {
  return (
    <AppShell>
      <ProductManager scope="store" allowCommission={false} />
    </AppShell>
  );
}
