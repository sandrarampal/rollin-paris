import { Suspense } from "react";
import MyCampaignList from "./MyCampaignList";

// useSearchParams doit être sous un <Suspense> pour le prérendu
export default function CampaignsJoinedPage() {
  return (
    <Suspense fallback={<p>Chargement des campagnes…</p>}>
      <MyCampaignList />
    </Suspense>
  );
}
