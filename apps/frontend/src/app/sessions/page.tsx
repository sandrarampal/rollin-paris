import { Suspense } from "react";
import SessionList from "./SessionList";

// useSearchParams doit être sous un <Suspense> pour le prérendu
export default function SessionsPage() {
  return (
    <Suspense fallback={<p>Chargement des sessions…</p>}>
      <SessionList />
    </Suspense>
  );
}
