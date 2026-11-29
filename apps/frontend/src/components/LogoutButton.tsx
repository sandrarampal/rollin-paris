"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import useAuth from "@/hook/useAuth";

type TLogoutButton = {
  // "icon" dans la barre latérale, "full" (icône + libellé) dans le profil
  variant?: "icon" | "full";
};

export default function LogoutButton({ variant = "icon" }: TLogoutButton) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { logout } = useAuth();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
  };

  if (variant === "full") {
    return (
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoggingOut}
        className="flex min-h-11 w-full cursor-pointer items-center gap-3 px-4 text-lead text-foreground transition-colors hover:text-gold disabled:cursor-not-allowed disabled:opacity-50"
      >
        <LogOut className="size-4 shrink-0 text-gold" aria-hidden />
        {isLoggingOut ? "Déconnexion…" : "Se déconnecter"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isLoggingOut}
      aria-label={isLoggingOut ? "Déconnexion…" : "Se déconnecter"}
      title="Se déconnecter"
      className="flex size-11 shrink-0 cursor-pointer md:size-8 items-center justify-center rounded-sm text-muted transition-colors hover:text-gold disabled:cursor-not-allowed disabled:opacity-50"
    >
      <LogOut className="size-4" aria-hidden />
    </button>
  );
}
