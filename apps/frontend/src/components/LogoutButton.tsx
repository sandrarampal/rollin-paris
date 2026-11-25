"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import useAuth from "@/hook/useAuth";

export default function LogoutButton() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { logout } = useAuth();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
  };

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
