"use client";

import MobileTabBar from "@/components/MobileTabBar";
import PrivateHeader from "@/components/PrivateHeader";
import PublicHeader from "@/components/PublicHeader";
import Sidebar from "@/components/Sidebar";
import useAuth from "@/hook/useAuth";

// Structure de l'application selon l'état de connexion. Rien n'est affiché
// autour du contenu pendant la restauration de la session, pour ne pas faire
// clignoter le mauvais header.
// Lien d'évitement : premier élément atteint au clavier, il saute l'en-tête
// et la navigation pour aller directement au contenu de la page
function SkipLink() {
  return (
    <a
      href="#contenu"
      className="sr-only rounded-sm bg-gold px-3 py-1 text-background focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
    >
      Aller au contenu
    </a>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <>{children}</>;
  }

  if (!isAuthenticated) {
    return (
      <>
        <SkipLink />
        <PublicHeader />
        <div
          id="contenu"
          tabIndex={-1}
          className="flex flex-1 flex-col outline-none"
        >
          {children}
        </div>
      </>
    );
  }

  return (
    <>
      <SkipLink />
      <PrivateHeader />
      <div className="flex flex-1 flex-col md:flex-row">
        <Sidebar />
        <div
          id="contenu"
          tabIndex={-1}
          // Sur téléphone, réserve la place de la barre du bas
          className="flex min-w-0 flex-1 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] outline-none md:pb-0"
        >
          {children}
        </div>
      </div>
      <MobileTabBar />
    </>
  );
}
