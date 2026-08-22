"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * Auth store with browser persistence (localStorage).
 *
 * Production note: access/refresh tokens are persisted client-side so a page
 * refresh or a new tab keeps the user signed in. SSR-safe: storage is only
 * read inside an effect, so server and first client render agree.
 */

const STORAGE_KEY = "sun.auth.v1";

type AuthData = {
  accessToken: string;
  refreshToken: string;
  userId: string;
  tenantId: string | null;
};

type AuthContextValue = {
  accessToken: string | null;
  refreshToken: string | null;
  userId: string | null;
  tenantId: string | null;
  isAuthenticated: boolean;
  ready: boolean;
  setAuth: (data: AuthData) => void;
  clearAuth: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readStorage(): AuthData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthData>;
    if (parsed?.accessToken && parsed?.refreshToken && parsed?.userId) {
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
        userId: parsed.userId,
        tenantId: parsed.tenantId ?? null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AuthData | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setData(readStorage());
    setReady(true);
  }, []);

  const setAuth = useCallback((next: AuthData) => {
    setData(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
  }, []);

  const clearAuth = useCallback(() => {
    setData(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      accessToken: data?.accessToken ?? null,
      refreshToken: data?.refreshToken ?? null,
      userId: data?.userId ?? null,
      tenantId: data?.tenantId ?? null,
      isAuthenticated: Boolean(data?.accessToken),
      ready,
      setAuth,
      clearAuth,
    }),
    [data, ready, setAuth, clearAuth]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthStore(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthStore must be used inside AuthProvider");
  return ctx;
}
