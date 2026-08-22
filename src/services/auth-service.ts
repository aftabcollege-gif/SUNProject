import { apiClient } from "@/services/api-client";

export type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  userId: string;
  tenantId: string | null;
};

export type MeResponse = {
  id: string;
  tenantId: string | null;
  fullName: string;
  phone: string;
  email: string | null;
  status: string;
  roles: string[];
  lastLoginAt: string | null;
};

export const authService = {
  register: (payload: { fullName: string; phone: string; email?: string; password: string }) =>
    apiClient("/api/v1/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  login: (payload: { phone: string; password: string }) =>
    apiClient<LoginResponse>("/api/v1/auth/login", { method: "POST", body: JSON.stringify(payload) }),

  me: (token: string) => apiClient<MeResponse>("/api/v1/auth/me", { method: "GET" }, token),

  updateProfile: (token: string, payload: { fullName?: string; email?: string | null }) =>
    apiClient<MeResponse>("/api/v1/auth/me", { method: "PATCH", body: JSON.stringify(payload) }, token),

  changePassword: (token: string, payload: { currentPassword: string; newPassword: string }) =>
    apiClient("/api/v1/auth/change-password", { method: "POST", body: JSON.stringify(payload) }, token),

  refresh: (refreshToken: string) =>
    apiClient<LoginResponse>("/api/v1/auth/refresh", { method: "POST", body: JSON.stringify({ refreshToken }) }),

  logout: (refreshToken: string) =>
    apiClient("/api/v1/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken }) }),
};
