import { Suspense } from "react";
import CampaignOpenedList from "./CampaignOpenedList";

// useSearchParams doit être sous un <Suspense> pour le prérendu
export default function CampaignOpenedPage() {
  return (
    <Suspense fallback={<p>Chargement des campagnes…</p>}>
      <CampaignOpenedList />
    </Suspense>
  );
}
