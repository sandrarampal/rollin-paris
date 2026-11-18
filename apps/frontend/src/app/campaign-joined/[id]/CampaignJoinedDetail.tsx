"use client";

import Link from "next/link";
import { ApiError, type Campaign, campaignApi, sessionApi } from "@/api";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import CampaignDescription from "@/components/CampaignDescription";
import CampaignDetailHeader from "@/components/CampaignDetailHeader";
import CampaignDetailInfos from "@/components/CampaignDetailInfos";
import CampaignRoster from "@/components/CampaignRoster";
import SessionCard from "@/components/SessionCard";
import useApiResource from "@/hook/useApiResource";
import useAuth from "@/hook/useAuth";
import useCampaign from "@/hook/useCampaign";

function getErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    // 401 : AuthProvider expire la session et AuthGuard redirige vers /login
    if (error.status === 401) return "Votre session a expiré.";
    if (error.status === 403) return "Vous n'avez pas accès à cette campagne.";
    if (error.status === 404) return "Cette campagne n'existe pas.";
  }
  return `Impossible de charger la campagne : ${error.message}`;
}

// En cours et à venir (défaut du back), jusqu'au maximum accepté par le back
const fetchSessions = (campaignId: string) =>
  sessionApi.getSessions({ campaignId, take: 100 });

export default function CampaignJoinedDetail({ id }: { id: string }) {
  const { campaign, isLoading, error, reload } = useCampaign(id);
  const { user } = useAuth();
  const isGameMaster = !!campaign && user?.id === campaign.gameMasterId;
  const isMember =
    isGameMaster ||
    (!!user && !!campaign?.memberships?.some((m) => m.user.id === user.id));

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink href="/campaign-joined" label="Mes campagnes" />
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
        campaign &&
        (isMember ? (
          <MemberView
            campaign={campaign}
            isGameMaster={isGameMaster}
            onCampaignChanged={reload}
          />
        ) : (
          <p role="alert" className="text-body text-error">
            Vous ne faites pas partie de cette campagne.{" "}
            <Link
              href={`/campaign-opened/${id}`}
              className="text-gold hover:underline"
            >
              Voir son annonce
            </Link>
          </p>
        ))
      )}
    </main>
  );
}

type TMemberView = {
  campaign: Campaign;
  isGameMaster: boolean;
  onCampaignChanged: () => void;
};

// Monté seulement pour un membre : personnages et séances ne sont pas
// demandés pour un visiteur (le back répondrait 403 aux personnages)
function MemberView({
  campaign,
  isGameMaster,
  onCampaignChanged,
}: TMemberView) {
  const characters = useApiResource(
    campaign.id,
    campaignApi.getCampaignCharacters,
  );
  const sessions = useApiResource(campaign.id, fetchSessions);

  const handleRemoved = () => {
    onCampaignChanged();
    sessions.reload();
  };

  return (
    <article className="flex flex-col gap-8">
      <div className="flex flex-col gap-6">
        <CampaignDetailHeader campaign={campaign} />
        <CampaignDetailInfos campaign={campaign} />
        <CampaignDescription description={campaign.description} />
      </div>

      {characters.error ? (
        <p role="alert" className="text-body text-error">
          Impossible de charger les personnages : {characters.error.message}
        </p>
      ) : (
        <CampaignRoster
          campaign={campaign}
          characters={characters.data ?? []}
          canManage={isGameMaster}
          isLoadingCharacters={characters.isLoading && !characters.data}
          onRemoved={handleRemoved}
        />
      )}

      <section className="flex flex-col gap-4">
        <h2 className="border-b border-border pb-2 font-display text-lead font-bold text-gold">
          Prochaines séances
          {!!sessions.data?.total && (
            <span className="text-muted"> ({sessions.data.total})</span>
          )}
        </h2>

        {sessions.isLoading && !sessions.data ? (
          <p className="text-body text-muted">Chargement…</p>
        ) : sessions.error ? (
          <p role="alert" className="text-body text-error">
            Impossible de charger les séances : {sessions.error.message}
          </p>
        ) : !sessions.data?.items.length ? (
          <p className="text-body text-muted">Aucune séance prévue.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {sessions.data.items.map((session) => (
              <li key={session.id}>
                <SessionCard session={session} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  );
}
