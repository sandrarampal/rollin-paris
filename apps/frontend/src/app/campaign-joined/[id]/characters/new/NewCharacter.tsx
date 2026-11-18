"use client";

import BackLink from "@/components/BackLink";
import CharacterForm from "@/components/CharacterForm";
import useAuth from "@/hook/useAuth";
import useCampaign from "@/hook/useCampaign";
import { CHARACTER_MESSAGES, isCampaignLocked } from "@/utils/characterRules";

export default function NewCharacter({ campaignId }: { campaignId: string }) {
  const { campaign, isLoading, error } = useCampaign(campaignId);
  const { user } = useAuth();
  const isPlayer =
    !!user && !!campaign?.memberships?.some((m) => m.user.id === user.id);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <BackLink
        href={`/campaign-joined/${campaignId}`}
        label="Retour à la campagne"
      />

      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h1 font-bold text-gold">
          Nouveau personnage
        </h1>
        {campaign && <p className="text-lead text-muted">{campaign.name}</p>}
      </header>

      {isLoading ? (
        <p className="text-body text-muted">Chargement de la campagne…</p>
      ) : error ? (
        <p role="alert" className="text-body text-error">
          Impossible de charger la campagne : {error.message}
        </p>
      ) : (
        campaign &&
        // Le back refuse aussi : on évite d'afficher un formulaire inutilisable
        (!isPlayer ? (
          <p role="alert" className="text-body text-error">
            {CHARACTER_MESSAGES.create.forbidden}
          </p>
        ) : isCampaignLocked(campaign) ? (
          <p role="alert" className="text-body text-error">
            {CHARACTER_MESSAGES.create.locked}
          </p>
        ) : (
          <CharacterForm campaignId={campaignId} />
        ))
      )}
    </main>
  );
}
