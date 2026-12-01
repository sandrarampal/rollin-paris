"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ApiError, authApi, setUnauthorizedHandler, type User } from "@/api";
import type { LoginPayload, RegisterPayload } from "@/api/auth";

type TAuthContext = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  // Vrai quand la session a pris fin sur un 401 et non par une déconnexion
  sessionExpired: boolean;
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
  const [sessionExpired, setSessionExpired] = useState(false);

  // Lu par le handler de 401, qui ne doit pas dépendre du rendu courant
  const userRef = useRef<User | null>(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Ancien stockage du token, abandonné au profit d'un cookie httpOnly : on
  // supprime celui qui traînerait encore dans le navigateur
  useEffect(() => {
    localStorage.removeItem("accessToken");
  }, []);

  // Un 401 ne signifie une session expirée que si l'utilisateur était
  // connecté ; sinon c'est un visiteur (ou un mauvais mot de passe au login)
  const expireSession = useCallback(() => {
    if (!userRef.current) return;
    setUser(null);
    setSessionExpired(true);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(expireSession);
    return () => setUnauthorizedHandler(null);
  }, [expireSession]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // L'échec de la révocation serveur (réseau coupé, token déjà expiré…)
      // ne doit pas empêcher la déconnexion côté client
    } finally {
      setUser(null);
      // Un 401 sur la révocation ne doit pas faire passer la déconnexion
      // volontaire pour une expiration
      setSessionExpired(false);
    }
  }, []);

  // Le cookie étant illisible en JS, seul l'appel à /auth/me dit si une
  // session existe : un 401 signifie simplement « pas connecté »
  const refreshUser = useCallback(async () => {
    try {
      setUser(await authApi.me());
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null);
      } else {
        throw error;
      }
    }
  }, []);

  // Restaure la session à partir du cookie au chargement de l'app.
  // Une erreur autre que 401 (réseau, 5xx) ne dit rien de la validité du
  // token : on garde l'état « chargement » et on réessaie, plutôt que de
  // traiter l'utilisateur comme déconnecté.
  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let attempt = 0;

    const restore = () => {
      refreshUser().then(
        () => {
          if (!cancelled) setIsLoading(false);
        },
        () => {
          if (cancelled) return;
          const delay = Math.min(1000 * 2 ** attempt, 30_000);
          attempt += 1;
          retryTimer = setTimeout(restore, delay);
        },
      );
    };

    restore();

    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
    };
  }, [refreshUser]);

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await authApi.login(payload);
    setUser(response.user);
    setSessionExpired(false);
    return response.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const response = await authApi.register(payload);
    setUser(response.user);
    setSessionExpired(false);
    return response.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: user !== null,
      isLoading,
      sessionExpired,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, sessionExpired, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
