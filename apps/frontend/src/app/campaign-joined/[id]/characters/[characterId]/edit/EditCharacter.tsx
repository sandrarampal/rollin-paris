"use client";

import { ApiError, characterApi } from "@/api";
import BackLink from "@/components/BackLink";
import CharacterForm from "@/components/CharacterForm";
import DeleteCharacterButton from "@/components/DeleteCharacterButton";
import useApiResource from "@/hook/useApiResource";
import useAuth from "@/hook/useAuth";
import useCampaign from "@/hook/useCampaign";
import { CHARACTER_MESSAGES, isCampaignLocked } from "@/utils/characterRules";

function getErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return "Vous n'avez pas accès à ce personnage.";
    if (error.status === 404) return "Ce personnage n'existe pas.";
  }
  return `Impossible de charger le personnage : ${error.message}`;
}

type TEditCharacter = { campaignId: string; characterId: string };

export default function EditCharacter({
  campaignId,
  characterId,
}: TEditCharacter) {
  const { data, isLoading, error } = useApiResource(
    characterId,
    characterApi.getCharacter,
  );
  // Le statut de la campagne n'est pas renvoyé avec le personnage
  const { campaign, error: campaignError } = useCampaign(campaignId);
  const { user } = useAuth();
  const character = isLoading || error ? null : data;
  const campaignHref = `/campaign-joined/${campaignId}`;
  const canEdit =
    !!character &&
    !!user &&
    (user.id === character.playerId || user.id === campaign?.gameMasterId);

  // Raison d'afficher un message à la place du formulaire, null si tout va bien
  const getBlockingMessage = (): string | null => {
    if (error) return getErrorMessage(error);
    if (campaignError) {
      return `Impossible de charger la campagne : ${campaignError.message}`;
    }
    if (character?.campaignId !== campaignId) {
      return "Ce personnage n'appartient pas à cette campagne.";
    }
    // Le back refuse aussi : on évite d'afficher un formulaire inutilisable
    if (!canEdit) return CHARACTER_MESSAGES.update.forbidden;
    if (campaign && isCampaignLocked(campaign)) {
      return CHARACTER_MESSAGES.update.locked;
    }
    return null;
  };
  const blockingMessage = getBlockingMessage();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <BackLink href={campaignHref} label="Retour à la campagne" />

      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h1 font-bold text-gold">
          Modifier le personnage
        </h1>
        {character && <p className="text-lead text-muted">{character.name}</p>}
      </header>

      {isLoading || (!campaign && !campaignError && !error) ? (
        <p className="text-body text-muted">Chargement du personnage…</p>
      ) : blockingMessage !== null || !character ? (
        <p role="alert" className="text-body text-error">
          {blockingMessage}
        </p>
      ) : (
        <>
          <CharacterForm campaignId={campaignId} character={character} />

          <section className="flex flex-col gap-3 border-t border-border pt-6">
            <h2 className="font-display text-lead font-bold text-error">
              Supprimer le personnage
            </h2>
            <p className="text-body text-muted">
              Le personnage et sa fiche seront définitivement supprimés.
            </p>
            <div>
              <DeleteCharacterButton
                character={character}
                redirectTo={campaignHref}
              />
            </div>
          </section>
        </>
      )}
    </main>
  );
}
