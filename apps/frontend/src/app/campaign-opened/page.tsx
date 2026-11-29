import { Suspense } from "react";
import CampaignOpenedList from "./CampaignOpenedList";

// useSearchParams doit être sous un <Suspense> pour le prérendu
export default function CampaignOpenedPage() {
  return (
    <Suspense
      fallback={
        <p className="px-4 py-6 text-body text-muted md:px-8 md:py-10">
          Chargement des campagnes…
        </p>
      }
    >
      <CampaignOpenedList />
    </Suspense>
  );
}
