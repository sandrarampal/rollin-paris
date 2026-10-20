import type { Campaign } from "@/api";
import Card from "@/components/Card";
import { getCampaignDetails } from "@/utils/campaignLabels";

type TCampaignDetailInfos = {
  campaign: Campaign;
};

export default function CampaignDetailInfos({
  campaign,
}: TCampaignDetailInfos) {
  const details = getCampaignDetails(campaign);

  if (details.length === 0) return null;

  return (
    <Card padding="lg">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {details.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-3">
            <Icon className="size-5 shrink-0 text-gold" aria-hidden />
            <div className="flex flex-col">
              <dt className="text-caption uppercase tracking-wider text-muted">
                {label}
              </dt>
              <dd className="text-body text-foreground">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </Card>
  );
}
