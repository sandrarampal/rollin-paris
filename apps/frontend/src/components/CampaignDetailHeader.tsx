import { Crown } from "lucide-react";
import type { Campaign } from "@/api";
import Tag from "@/components/Tag";

// Une campagne en pause peut rouvrir : on ne la présente pas comme fermée
const STATUS_MESSAGES: Record<Exclude<Campaign["status"], "OPEN">, string> = {
  PAUSED: "Cette campagne est en pause et ne recrute pas pour le moment.",
  CLOSED: "Cette campagne ne recrute plus de joueurs.",
  COMPLETED: "Cette campagne est terminée.",
};

type TCampaignDetailHeader = {
  campaign: Campaign;
};

export default function CampaignDetailHeader({
  campaign,
}: TCampaignDetailHeader) {
  return (
    <header className="flex flex-col gap-2">
      {campaign.gameSystem && (
        <Tag className="self-start">{campaign.gameSystem.name}</Tag>
      )}

      <h1 className="font-display text-h1 font-bold text-gold">
        {campaign.name}
      </h1>

      {campaign.gameMaster && (
        <p className="flex items-center gap-1.5 text-label text-muted">
          <Crown className="size-3.5 shrink-0" aria-hidden />
          MJ : {campaign.gameMaster.pseudo}
        </p>
      )}

      {campaign.status !== "OPEN" && (
        <p className="text-label text-error">
          {STATUS_MESSAGES[campaign.status]}
        </p>
      )}
    </header>
  );
}
