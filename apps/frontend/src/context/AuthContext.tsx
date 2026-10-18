"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ApiError,
  authApi,
  clearAccessToken,
  getAccessToken,
  type User,
} from "@/api";
import type { LoginPayload, RegisterPayload } from "@/api/auth";

type TAuthContext = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

export const AuthContext = createContext<TAuthContext | null>(null);

export default function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Nettoie la session locale sans appeler l'API (token déjà invalide)
  const clearSession = useCallback(() => {
    clearAccessToken();
    setUser(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // L'échec de la révocation serveur ne doit pas empêcher la
      // déconnexion côté client : le token est supprimé dans tous les cas.
    } finally {
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null);
      return;
    }

    try {
      setUser(await authApi.me());
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession();
      } else {
        throw error;
      }
    }
  }, [clearSession]);

  // Restaure la session à partir du token stocké au chargement de l'app
  useEffect(() => {
    const restore = getAccessToken()
      ? authApi.me().then(setUser, (error) => {
          if (error instanceof ApiError && error.status === 401) {
            clearAccessToken();
          }
        })
      : Promise.resolve();

    restore.finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await authApi.login(payload);
    setUser(response.user);
    return response.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await authApi.register(payload);
    setUser(response.user);
    return response.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
