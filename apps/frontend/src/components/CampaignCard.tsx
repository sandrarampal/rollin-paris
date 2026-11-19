import { ChevronRight, Crown } from "lucide-react";
import Link from "next/link";
import type { Campaign } from "@/api";
import Card from "@/components/Card";
import Tag from "@/components/Tag";
import { getCampaignDetails } from "@/utils/campaignLabels";

type TCampaignCard = {
  campaign: Campaign;
  href: string;
  // Badges affichés à côté du système de jeu (rôle, statut…)
  badges?: string[];
};

export default function CampaignCard({
  campaign,
  href,
  badges = [],
}: TCampaignCard) {
  const details = getCampaignDetails(campaign);

  return (
    <Link
      href={href}
      className="group block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
    >
      <Card
        padding="lg"
        className="flex flex-col gap-4 transition-colors group-hover:border-gold sm:flex-row sm:items-center sm:gap-6"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {(campaign.gameSystem || badges.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {campaign.gameSystem && <Tag>{campaign.gameSystem.name}</Tag>}
              {/* Deux badges peuvent avoir le même libellé : clé par position */}
              {badges.map((badge, index) => (
                <Tag key={index}>{badge}</Tag>
              ))}
            </div>
          )}

          <h2 className="font-display text-lead font-bold text-foreground transition-colors group-hover:text-gold">
            {campaign.name}
          </h2>

          {campaign.gameMaster && (
            <p className="flex items-center gap-1.5 text-label text-muted">
              <Crown className="size-3.5 shrink-0" aria-hidden />
              MJ : {campaign.gameMaster.pseudo}
            </p>
          )}

          {campaign.description && (
            <p className="line-clamp-2 text-body text-foreground/80">
              {campaign.description}
            </p>
          )}
        </div>

        {details.length > 0 && (
          <dl className="flex flex-wrap gap-x-6 gap-y-3 border-t border-border pt-4 sm:shrink-0 sm:flex-col sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
            {details.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-2">
                <Icon className="size-4 shrink-0 text-gold" aria-hidden />
                <dt className="sr-only">{label}</dt>
                <dd className="text-body text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <ChevronRight
          className="hidden size-5 shrink-0 text-muted transition-colors group-hover:text-gold sm:block"
          aria-hidden
        />
      </Card>
    </Link>
  );
}
