import { ChevronRight, Clock, Crown, Signal, Users } from "lucide-react";
import Link from "next/link";
import type { Campaign } from "@/api";
import Card from "@/components/Card";
import {
  EXPERIENCE_LEVEL_LABELS,
  formatDuration,
} from "@/utils/campaignLabels";

type TCampaignCard = {
  campaign: Campaign;
  href: string;
};

export default function CampaignCard({ campaign, href }: TCampaignCard) {
  const details = [
    campaign.experienceLevel && {
      icon: Signal,
      label: "Niveau",
      value: EXPERIENCE_LEVEL_LABELS[campaign.experienceLevel],
    },
    campaign.maxPlayers && {
      icon: Users,
      label: "Joueurs",
      value: `${campaign.maxPlayers} max`,
    },
    campaign.averageSessionDuration && {
      icon: Clock,
      label: "Session",
      value: formatDuration(campaign.averageSessionDuration),
    },
  ].filter(Boolean) as { icon: typeof Users; label: string; value: string }[];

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
          {campaign.gameSystem && (
            <span className="self-start rounded-sm border border-border-strong px-2 py-0.5 font-display text-tag uppercase tracking-wider text-gold">
              {campaign.gameSystem.name}
            </span>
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
