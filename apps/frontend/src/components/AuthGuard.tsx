"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import useAuth from "@/hook/useAuth";
import getRedirectPath from "@/utils/getRedirectPath";

// Seules routes accessibles sans être connecté
const PUBLIC_ROUTES = ["/", "/login", "/signup"];
// Routes réservées aux visiteurs non connectés
const GUEST_ONLY_ROUTES = ["/login", "/signup"];

// Le token est dans le localStorage, invisible côté serveur : la protection
// des pages se fait donc côté client, une fois la session restaurée.
export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isPublic = PUBLIC_ROUTES.includes(pathname);
  const isGuestOnly = GUEST_ONLY_ROUTES.includes(pathname);

  useEffect(() => {
    if (isLoading) return;

    if (!isPublic && !isAuthenticated) {
      // On mémorise la page demandée pour y revenir après la connexion
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
    } else if (isGuestOnly && isAuthenticated) {
      // Même destination que LoginForm après connexion, pour ne pas
      // écraser le paramètre redirect
      router.replace(getRedirectPath());
    }
  }, [isLoading, isAuthenticated, isPublic, isGuestOnly, pathname, router]);

  // Rien n'est affiché tant qu'on ne sait pas si l'utilisateur est connecté,
  // pour ne pas laisser apparaître une page à laquelle il n'a pas accès.
  const shouldHide =
    (!isPublic && (isLoading || !isAuthenticated)) ||
    (isGuestOnly && (isLoading || isAuthenticated));

  if (shouldHide) {
    return null;
  }

  return <>{children}</>;
}
