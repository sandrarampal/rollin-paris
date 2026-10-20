"use client";

import { ApiError } from "@/api";
import BackLink from "@/components/BackLink";
import CampaignDescription from "@/components/CampaignDescription";
import CampaignDetailHeader from "@/components/CampaignDetailHeader";
import CampaignDetailInfos from "@/components/CampaignDetailInfos";
import useCampaign from "@/hook/useCampaign";

export default function CampaignOpenedDetail({ id }: { id: string }) {
  const { campaign, isLoading, error } = useCampaign(id);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <BackLink href="/campaign-opened" label="Campagnes ouvertes" />

      {isLoading ? (
        <p className="text-body text-muted">Chargement de la campagne…</p>
      ) : error ? (
        <p role="alert" className="text-body text-error">
          {error instanceof ApiError &&
          (error.status === 404 || error.status === 400)
            ? "Cette campagne n'existe pas."
            : `Impossible de charger la campagne : ${error.message}`}
        </p>
      ) : (
        campaign && (
          <article className="flex flex-col gap-6">
            <CampaignDetailHeader campaign={campaign} />
            <CampaignDetailInfos campaign={campaign} />
            <CampaignDescription description={campaign.description} />
          </article>
        )
      )}
    </main>
  );
}
