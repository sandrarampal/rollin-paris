"use client";

import BackLink from "@/components/BackLink";
import CampaignForm from "@/components/CampaignForm";
import DeleteCampaignButton from "@/components/DeleteCampaignButton";
import useAuth from "@/hook/useAuth";
import useCampaign from "@/hook/useCampaign";

export default function EditCampaign({ id }: { id: string }) {
  const { campaign, isLoading, error } = useCampaign(id);
  const { user } = useAuth();
  const detailHref = `/campaign-opened/${id}`;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <BackLink href={detailHref} label="Retour à la campagne" />

      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h1 font-bold text-gold">
          Modifier la campagne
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
        (user?.id !== campaign.gameMasterId ? (
          // Le back refuse aussi : on évite d'afficher un formulaire inutilisable
          <p role="alert" className="text-body text-error">
            Seul le MJ peut modifier cette campagne.
          </p>
        ) : (
          <>
            <CampaignForm campaign={campaign} />

            <section className="flex flex-col gap-3 border-t border-border pt-6">
              <h2 className="font-display text-lead font-bold text-error">
                Supprimer la campagne
              </h2>
              <p className="text-body text-muted">
                Candidatures, joueurs et personnages seront définitivement
                supprimés. Les sessions planifiées sont conservées mais
                détachées de la campagne.
              </p>
              <div>
                <DeleteCampaignButton campaign={campaign} />
              </div>
            </section>
          </>
        ))
      )}
    </main>
  );
}
