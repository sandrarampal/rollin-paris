"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/Button";
import useAuth from "@/hook/useAuth";

export default function LogoutButton() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const { logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await logout();
    router.push("/login");
  };

  return (
    <Button
      content={isLoggingOut ? "Déconnexion…" : "Se déconnecter"}
      variant="dark"
      type="button"
      onClick={handleLogout}
      disabled={isLoggingOut}
    />
  );
}
