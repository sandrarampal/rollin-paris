"use client";

import { useState } from "react";
import { ApiError } from "@/api";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import CampaignApplication from "@/components/CampaignApplication";
import CampaignApplicationsManager from "@/components/CampaignApplicationsManager";
import CampaignDescription from "@/components/CampaignDescription";
import CampaignDetailHeader from "@/components/CampaignDetailHeader";
import CampaignDetailInfos from "@/components/CampaignDetailInfos";
import CampaignPlayers from "@/components/CampaignPlayers";
import CampaignQuestions from "@/components/CampaignQuestions";
import useAuth from "@/hook/useAuth";
import useCampaign from "@/hook/useCampaign";
import { getRemainingSeats } from "@/utils/campaignLabels";

function getErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    // 401 : AuthProvider expire la session et AuthGuard redirige vers /login
    if (error.status === 401) return "Votre session a expiré.";
    if (error.status === 403) {
      return "Vous n'avez pas accès à cette campagne.";
    }
    if (error.status === 404) return "Cette campagne n'existe pas.";
  }
  return `Impossible de charger la campagne : ${error.message}`;
}

export default function CampaignOpenedDetail({ id }: { id: string }) {
  const { campaign, isLoading, error, reload } = useCampaign(id);
  const { user } = useAuth();
  const isMember =
    !!user && !!campaign?.memberships?.some((m) => m.user.id === user.id);
  const isGameMaster = !!campaign && user?.id === campaign.gameMasterId;
  // Recharge les candidatures quand un joueur retiré voit la sienne refusée
  const [applicationsKey, setApplicationsKey] = useState(0);

  const handlePlayerRemoved = () => {
    reload();
    setApplicationsKey((key) => key + 1);
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <div className="flex items-center justify-between gap-3">
        <BackLink href="/campaign-opened" label="Campagnes ouvertes" />
        {isGameMaster && (
          <div className="flex gap-3">
            <Button
              content="Nouvelle séance"
              variant="gold"
              href={`/sessions/new?campaignId=${id}`}
            />
            <Button
              content="Modifier"
              variant="dark"
              href={`/campaign-opened/${id}/edit`}
            />
          </div>
        )}
      </div>

      {isLoading ? (
        <p className="text-body text-muted">Chargement de la campagne…</p>
      ) : error ? (
        <p role="alert" className="text-body text-error">
          {getErrorMessage(error)}
        </p>
      ) : (
        campaign && (
          <article className="flex flex-col gap-6">
            <CampaignDetailHeader campaign={campaign} />
            <CampaignDetailInfos campaign={campaign} />
            <CampaignDescription description={campaign.description} />
            <CampaignPlayers
              campaign={campaign}
              canManage={isGameMaster}
              onRemoved={handlePlayerRemoved}
            />
            {isGameMaster ? (
              <CampaignApplicationsManager
                key={applicationsKey}
                campaignId={campaign.id}
                onDecided={reload}
              />
            ) : (
              !isMember &&
              campaign.status === "OPEN" &&
              getRemainingSeats(campaign) !== 0 &&
              user && <CampaignApplication campaign={campaign} />
            )}
            <CampaignQuestions
              campaign={campaign}
              userId={user?.id}
              isGameMaster={isGameMaster}
            />
          </article>
        )
      )}
    </main>
  );
}
