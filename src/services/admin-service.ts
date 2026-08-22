import { apiClient } from "@/services/api-client";

export type CustomerStatsRow = {
  customer: { id: string; tenantId: string; userId: string; preferences: Record<string, unknown>; createdAt: string };
  user: { id: string; fullName: string; phone: string; email: string | null; status: string };
  orderCount: number;
  totalAmount: string;
  lastOrderAt: string | null;
};

export type OrderStatusRow = {
  order: {
    id: string;
    orderNo: string;
    status: string;
    totalAmount: string;
    createdAt: string;
  };
  customerName: string;
  customerPhone: string;
  storeName: string;
};

export type CrmInteractionRow = {
  id: string;
  tenantId: string;
  customerId: string;
  actorUserId: string | null;
  channel: string;
  subject: string;
  detail: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type SystemConfigRow = {
  id: string;
  tenantId: string | null;
  key: string;
  value: Record<string, unknown>;
  isSecretRef: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CategoryRow = {
  id: string;
  tenantId: string | null;
  parentId: string | null;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
};

export type BrandRow = {
  id: string;
  tenantId: string | null;
  name: string;
  slug: string;
  createdAt: string;
};

export type ActivityRow = {
  id: string;
  customerId: string | null;
  type: string;
  meta: Record<string, unknown>;
  createdAt: string;
};

export const adminService = {
  // ── Customers ────────────────────────────────────────────────
  customers: (token: string) => apiClient<CustomerStatsRow[]>("/api/v1/customers", { method: "GET" }, token),
  vendorCustomers: (token: string) =>
    apiClient<CustomerStatsRow[]>("/api/v1/customers?scope=vendor", { method: "GET" }, token),
  customerActivities: (customerId: string, token: string) =>
    apiClient<ActivityRow[]>(`/api/v1/customers/activities?customerId=${customerId}`, { method: "GET" }, token),

  // ── Orders ───────────────────────────────────────────────────
  myOrders: (token: string) =>
    apiClient<
      Array<{
        id: string;
        orderNo: string;
        status: string;
        totalAmount: string;
        createdAt: string;
      }>
    >("/api/v1/commerce/orders", { method: "GET" }, token),
  orders: (token: string) => apiClient<OrderStatusRow[]>("/api/v1/commerce/orders?scope=admin", { method: "GET" }, token),
  vendorOrders: (token: string) =>
    apiClient<OrderStatusRow[]>("/api/v1/commerce/orders?scope=vendor", { method: "GET" }, token),
  updateOrderStatus: (orderId: string, nextStatus: string, token: string) =>
    apiClient(`/api/v1/commerce/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ nextStatus }),
    }, token),

  // ── CRM ──────────────────────────────────────────────────────
  crmInteractions: (customerId: string | undefined, token: string) =>
    apiClient<CrmInteractionRow[]>(
      `/api/v1/crm/interactions${customerId ? `?customerId=${customerId}` : ""}`,
      { method: "GET" },
      token
    ),
  createCrmInteraction: (
    payload: { customerId: string; channel: string; subject: string; detail: string; metadata?: Record<string, unknown> },
    token: string
  ) => apiClient<CrmInteractionRow>("/api/v1/crm/interactions", { method: "POST", body: JSON.stringify(payload) }, token),

  // ── System config (base info) ────────────────────────────────
  systemConfigs: (token: string) => apiClient<SystemConfigRow[]>("/api/v1/system/config", { method: "GET" }, token),
  upsertSystemConfig: (
    payload: { key: string; value: Record<string, unknown>; isSecretRef?: boolean },
    token: string
  ) => apiClient<SystemConfigRow>("/api/v1/system/config", { method: "POST", body: JSON.stringify(payload) }, token),
  deleteSystemConfig: (key: string, token: string) =>
    apiClient(`/api/v1/system/config/${encodeURIComponent(key)}`, { method: "DELETE" }, token),

  // ── Categories / brands ──────────────────────────────────────
  categories: (token: string) => apiClient<CategoryRow[]>("/api/v1/catalog/categories", { method: "GET" }, token),
  createCategory: (payload: { name: string; slug: string; parentId?: string }, token: string) =>
    apiClient<CategoryRow>("/api/v1/catalog/categories", { method: "POST", body: JSON.stringify(payload) }, token),
  updateCategory: (
    id: string,
    patch: Partial<{ name: string; slug: string; parentId: string | null; isActive: boolean }>,
    token: string
  ) => apiClient<CategoryRow>(`/api/v1/catalog/categories/${id}`, { method: "PUT", body: JSON.stringify(patch) }, token),
  deleteCategory: (id: string, token: string) =>
    apiClient(`/api/v1/catalog/categories/${id}`, { method: "DELETE" }, token),

  brands: (token: string) => apiClient<BrandRow[]>("/api/v1/catalog/brands", { method: "GET" }, token),
  createBrand: (payload: { name: string; slug: string }, token: string) =>
    apiClient<BrandRow>("/api/v1/catalog/brands", { method: "POST", body: JSON.stringify(payload) }, token),
  updateBrand: (id: string, patch: Partial<{ name: string; slug: string }>, token: string) =>
    apiClient<BrandRow>(`/api/v1/catalog/brands/${id}`, { method: "PUT", body: JSON.stringify(patch) }, token),
  deleteBrand: (id: string, token: string) => apiClient(`/api/v1/catalog/brands/${id}`, { method: "DELETE" }, token),

  // ── Customer profile (self) ──────────────────────────────────
  addresses: (token: string) =>
    apiClient<Array<{ id: string; province: string; city: string; line1: string; postalCode: string; isDefault: boolean }>>(
      "/api/v1/customers/addresses",
      { method: "GET" },
      token
    ),
  createAddress: (
    payload: { province: string; city: string; line1: string; postalCode: string; isDefault?: boolean },
    token: string
  ) => apiClient("/api/v1/customers/addresses", { method: "POST", body: JSON.stringify(payload) }, token),
  updateAddress: (
    addressId: string,
    patch: Partial<{ province: string; city: string; line1: string; postalCode: string; isDefault: boolean }>,
    token: string
  ) => apiClient(`/api/v1/customers/addresses/${addressId}`, { method: "PUT", body: JSON.stringify(patch) }, token),
  deleteAddress: (addressId: string, token: string) =>
    apiClient(`/api/v1/customers/addresses/${addressId}`, { method: "DELETE" }, token),
};
