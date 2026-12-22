"use client";

import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

const SLOW_DELAY_MS = 4000;

// Attente de la première réponse de l'API. Son hébergement la met en veille
// quand elle n'est pas utilisée : passé quelques secondes, on explique le délai.
export default function LoadingScreen() {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div
        role="status"
        className="flex max-w-md flex-col items-center gap-3 text-center"
      >
        <LoaderCircle
          aria-hidden="true"
          className="size-8 text-gold motion-safe:animate-spin"
        />
        <p className="text-lead">Chargement…</p>
        {isSlow && (
          <p className="text-body text-muted">
            Le serveur se réveille après une période d’inactivité. Cela peut
            prendre jusqu’à une minute.
          </p>
        )}
      </div>
    </main>
  );
}
