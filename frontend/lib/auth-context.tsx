"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { NaviProfile } from "@/lib/types";
import { fetchMe } from "@/lib/api";

const TOKEN_STORAGE_KEY = "pandora.token";

interface AuthContextValue {
  token: string | null;
  navi: NaviProfile | null;
  isLoading: boolean;
  login: (token: string, navi: NaviProfile) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [navi, setNavi] = useState<NaviProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!stored) {
      Promise.resolve().then(() => setIsLoading(false));
      return;
    }
    fetchMe(stored)
      .then((profile) => {
        setToken(stored);
        setNavi(profile);
      })
      .catch(() => {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback((newToken: string, profile: NaviProfile) => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setNavi(profile);
  }, []);

  const logout = useCallback(() => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setNavi(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, navi, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
