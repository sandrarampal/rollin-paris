"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import LoadingScreen from "@/components/LoadingScreen";
import useAuth from "@/hook/useAuth";
import getRedirectPath from "@/utils/getRedirectPath";

// Seules routes accessibles sans être connecté
const PUBLIC_ROUTES = ["/", "/login", "/signup"];
// Routes réservées aux visiteurs non connectés (un utilisateur connecté qui
// arrive sur l'accueil est envoyé vers son dashboard)
const GUEST_ONLY_ROUTES = ["/", "/login", "/signup"];

// Le cookie de session appartient à l'API : la protection des pages se fait
// donc côté client, une fois la session restaurée via /auth/me.
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, sessionExpired } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isPublic = PUBLIC_ROUTES.includes(pathname);
  const isGuestOnly = GUEST_ONLY_ROUTES.includes(pathname);

  // Permet de distinguer un visiteur jamais connecté d'un utilisateur qui
  // vient de se déconnecter
  const wasAuthenticated = useRef(false);

  useEffect(() => {
    if (isLoading) return;

    // Une session expirée (401) n'est pas une déconnexion volontaire : on
    // garde la page demandée pour y revenir après reconnexion
    const justLoggedOut =
      wasAuthenticated.current && !isAuthenticated && !sessionExpired;
    wasAuthenticated.current = isAuthenticated;

    if (!isPublic && !isAuthenticated) {
      if (justLoggedOut) {
        // Déconnexion volontaire : pas de retour vers la page quittée
        router.replace("/login");
        return;
      }
      // On mémorise la page demandée pour y revenir après la connexion, avec
      // ses paramètres et son ancre (ex. code d'invitation)
      const { search, hash } = window.location;
      const requested = pathname + search + hash;
      router.replace(`/login?redirect=${encodeURIComponent(requested)}`);
    } else if (isGuestOnly && isAuthenticated) {
      // Même destination que LoginForm après connexion, pour ne pas
      // écraser le paramètre redirect
      router.replace(getRedirectPath());
    }
  }, [
    isLoading,
    isAuthenticated,
    sessionExpired,
    isPublic,
    isGuestOnly,
    pathname,
    router,
  ]);

  // Tant qu'on ne sait pas si l'utilisateur est connecté, un écran d'attente
  // remplace la page, à laquelle il n'a peut-être pas accès.
  if (isLoading && (!isPublic || isGuestOnly)) {
    return <LoadingScreen />;
  }

  // Redirection en cours (voir l'effet ci-dessus) : rien n'est affiché
  const isRedirecting =
    (!isPublic && !isAuthenticated) || (isGuestOnly && isAuthenticated);

  if (isRedirecting) {
    return null;
  }

  return <>{children}</>;
}
