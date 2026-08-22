import { apiClient } from "@/services/api-client";

export type VendorRow = {
  id: string;
  tenantId: string;
  ownerUserId: string;
  legalName: string;
  nationalId: string;
  verificationStatus: "pending" | "verified" | "suspended" | "rejected";
  businessInfo: Record<string, unknown>;
  financialInfo: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type StoreRow = {
  id: string;
  tenantId: string;
  vendorId: string;
  name: string;
  slug: string;
  settings: Record<string, unknown>;
  status: "draft" | "active" | "inactive";
  createdAt: string;
  updatedAt: string;
};

export type StoreListRow = {
  store: { id: string; name: string; slug: string; status: string; settings?: Record<string, unknown> };
  vendorId: string;
  legalName: string;
};

export const vendorService = {
  listVendors: (token: string) => apiClient<VendorRow[]>("/api/v1/vendors", { method: "GET" }, token),

  myVendor: (token: string) => apiClient<VendorRow>("/api/v1/vendors/mine", { method: "GET" }, token),

  createVendor: (
    payload: {
      legalName: string;
      nationalId: string;
      ownerFullName?: string;
      ownerPhone?: string;
      ownerPassword?: string;
      businessInfo?: Record<string, unknown>;
      financialInfo?: Record<string, unknown>;
    },
    token: string
  ) => apiClient<VendorRow>("/api/v1/vendors", { method: "POST", body: JSON.stringify(payload) }, token),

  updateVendor: (
    vendorId: string,
    patch: Partial<{
      legalName: string;
      nationalId: string;
      verificationStatus: VendorRow["verificationStatus"];
      businessInfo: Record<string, unknown>;
      financialInfo: Record<string, unknown>;
    }>,
    token: string
  ) =>
    apiClient<VendorRow>(`/api/v1/vendors/${vendorId}`, { method: "PUT", body: JSON.stringify(patch) }, token),

  listStores: (vendorId: string, token: string) =>
    apiClient<StoreRow[]>(`/api/v1/vendors/${vendorId}/stores`, { method: "GET" }, token),

  ownedStores: (token: string) => apiClient<StoreListRow[]>("/api/v1/stores/owned", { method: "GET" }, token),

  allStores: (token: string) => apiClient<StoreListRow[]>("/api/v1/stores/all", { method: "GET" }, token),

  getStore: (storeId: string, token: string) =>
    apiClient<StoreRow>(`/api/v1/stores/${storeId}`, { method: "GET" }, token),

  createStore: (
    payload: { name: string; slug: string; settings?: Record<string, unknown> },
    token: string
  ) => apiClient<StoreRow>("/api/v1/stores", { method: "POST", body: JSON.stringify(payload) }, token),

  createStoreForVendor: (
    vendorId: string,
    payload: { name: string; slug: string; settings?: Record<string, unknown> },
    token: string
  ) =>
    apiClient<StoreRow>(`/api/v1/vendors/${vendorId}/stores`, { method: "POST", body: JSON.stringify(payload) }, token),

  updateStore: (
    storeId: string,
    patch: Partial<{ name: string; slug: string; status: StoreRow["status"]; settings: Record<string, unknown> }>,
    token: string
  ) => apiClient<StoreRow>(`/api/v1/stores/${storeId}`, { method: "PUT", body: JSON.stringify(patch) }, token),

  archiveStore: (storeId: string, token: string) =>
    apiClient<StoreRow>(`/api/v1/stores/${storeId}`, { method: "DELETE" }, token),

  adminOrders: (token: string) =>
    apiClient<
      Array<{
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
      }>
    >("/api/v1/commerce/orders?scope=admin", { method: "GET" }, token),

  vendorOrders: (token: string) =>
    apiClient<
      Array<{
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
      }>
    >("/api/v1/commerce/orders?scope=vendor", { method: "GET" }, token),
};
