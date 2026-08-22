import { apiClient } from "@/services/api-client";

export type ProductRow = {
  id: string;
  tenantId: string;
  storeId: string;
  categoryId: string | null;
  title: string;
  description: string;
  status: "draft" | "published" | "archived";
  basePrice: string;
  discountPercent: string;
  imageUrl: string | null;
  commissionType: "percent" | "fixed";
  commissionValue: string;
};

export type StoreListRow = {
  store: { id: string; name: string; slug: string; status: string };
  vendorId: string;
  legalName: string;
};

export type VariantRow = {
  id: string;
  sku: string;
  title: string;
  price: string;
  stockQty: number;
  isDefault: boolean;
};

export type ProductWithStore = { product: ProductRow; storeName: string; variantId: string; stockQty: number };
export type ProductWithStoreRow = { product: ProductRow; store: { name: string }; variantId: string; stockQty: number };
export type ProductDetail = { product: ProductRow; variants: VariantRow[] };

export type BaseListOption = { value: string; label: string; sortOrder: number };
export type BaseList = {
  id: string;
  code: string;
  label: string;
  isActive: boolean;
  items: Array<{ id: string; value: string; label: string; sortOrder: number; isActive: boolean }>;
};

export const catalogService = {
  listProducts: (storeId: string, token: string) =>
    apiClient<ProductWithStoreRow[]>(
      `/api/v1/catalog/products?storeId=${storeId}`,
      { method: "GET" },
      token
    ),

  listAllProducts: (token: string) =>
    apiClient<ProductWithStore[]>(`/api/v1/catalog/products?scope=tenant`, { method: "GET" }, token),

  getProduct: (id: string, token: string) =>
    apiClient<ProductDetail>(`/api/v1/catalog/products/${id}`, { method: "GET" }, token),

  createProduct: (
    payload: {
      storeId: string;
      categoryId?: string;
      title: string;
      description: string;
      basePrice: number;
      discountPercent?: number;
      imageUrl?: string;
      commissionType?: "percent" | "fixed";
      commissionValue?: number;
      variants: Array<{
        sku: string;
        title: string;
        price: number;
        stockQty: number;
        isDefault?: boolean;
      }>;
    },
    token: string
  ) => apiClient(`/api/v1/catalog/products`, { method: "POST", body: JSON.stringify(payload) }, token),

  updateProduct: (
    id: string,
    patch: Partial<{
      title: string;
      description: string;
      basePrice: number;
      discountPercent: number;
      status: "draft" | "published" | "archived";
      categoryId: string | null;
      imageUrl: string | null;
      commissionType: "percent" | "fixed";
      commissionValue: number;
    }>,
    token: string
  ) => apiClient<ProductRow>(`/api/v1/catalog/products/${id}`, { method: "PUT", body: JSON.stringify(patch) }, token),

  deleteProduct: (id: string, token: string) =>
    apiClient(`/api/v1/catalog/products/${id}`, { method: "DELETE" }, token),

  adjustInventory: (
    payload: {
      variantId: string;
      movementType: "in" | "out" | "adjustment";
      quantity: number;
      reason: string;
    },
    token: string
  ) =>
    apiClient(`/api/v1/catalog/inventory/movements`, {
      method: "POST",
      body: JSON.stringify(payload),
    }, token),

  listCategories: (token: string) =>
    apiClient<Array<{ id: string; tenantId: string | null; parentId: string | null; name: string; slug: string; isActive: boolean }>>(
      `/api/v1/catalog/categories`,
      { method: "GET" },
      token
    ),

  myStores: (token: string) => apiClient<StoreListRow[]>(`/api/v1/stores/owned`, { method: "GET" }, token),

  allStores: (token: string) => apiClient<StoreListRow[]>(`/api/v1/stores/all`, { method: "GET" }, token),

  baseLists: (token: string) => apiClient<BaseList[]>(`/api/v1/system/base-lists`, { method: "GET" }, token),

  createBaseList: (
    payload: { code: string; label: string; items?: BaseListOption[] },
    token: string
  ) => apiClient<BaseList>(`/api/v1/system/base-lists`, { method: "POST", body: JSON.stringify(payload) }, token),

  addBaseListItem: (
    code: string,
    payload: { value: string; label: string; sortOrder?: number },
    token: string
  ) =>
    apiClient(`/api/v1/system/base-lists/${code}/items`, { method: "POST", body: JSON.stringify(payload) }, token),

  updateBaseListItem: (
    code: string,
    itemId: string,
    patch: Partial<{ value: string; label: string; sortOrder: number; isActive: boolean }>,
    token: string
  ) =>
    apiClient(`/api/v1/system/base-lists/${code}/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    }, token),

  deleteBaseListItem: (code: string, itemId: string, token: string) =>
    apiClient(`/api/v1/system/base-lists/${code}/items/${itemId}`, { method: "DELETE" }, token),
};
