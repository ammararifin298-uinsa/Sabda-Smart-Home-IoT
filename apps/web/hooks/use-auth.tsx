"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AuthUser } from "@/lib/auth-session";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAdmin: boolean;
  actorLabel: string;
  refreshUser: () => Promise<void>;
  login: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; user?: AuthUser; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          authenticated: boolean;
          user: AuthUser | null;
        };
        setUser(data.authenticated ? data.user : null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        authenticated?: boolean;
        user?: AuthUser;
        error?: string;
      };
      if (res.ok && data.user) {
        setUser(data.user);
        return { ok: true, user: data.user };
      }
      return {
        ok: false,
        error: data.error || "Email atau kata sandi tidak cocok.",
      };
    } catch {
      return { ok: false, error: "Gagal menghubungi layanan autentikasi." };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
    }
  }, []);

  const isAdmin = user?.role === "admin";
  const actorLabel = user
    ? `${user.relation} (${user.name})`
    : "Pengguna Dashboard";

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAdmin,
      actorLabel,
      refreshUser,
      login,
      logout,
    }),
    [user, loading, isAdmin, actorLabel, refreshUser, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }
  return ctx;
}
