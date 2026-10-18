"use client";

import PrivateHeader from "@/components/PrivateHeader";
import PublicHeader from "@/components/PublicHeader";
import Sidebar from "@/components/Sidebar";
import useAuth from "@/hook/useAuth";

// Structure de l'application selon l'état de connexion. Rien n'est affiché
// autour du contenu pendant la restauration de la session, pour ne pas faire
// clignoter le mauvais header.
export default function AppShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <>{children}</>;
  }

  if (!isAuthenticated) {
    return (
      <>
        <PublicHeader />
        {children}
      </>
    );
  }

  return (
    <>
      <PrivateHeader />
      <div className="flex flex-1 flex-col md:flex-row">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </>
  );
}
