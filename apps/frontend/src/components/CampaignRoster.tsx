"use client";

import { X } from "lucide-react";
import { useState } from "react";
import type { Campaign, Character } from "@/api";
import Card from "@/components/Card";
import RemovePlayerModal, {
  type TRemovablePlayer,
} from "@/components/RemovePlayerModal";

type TCampaignRoster = {
  campaign: Campaign;
  characters: Character[];
  canManage?: boolean;
  // Personnages pas encore reçus : on n'affiche pas « aucun personnage »
  isLoadingCharacters?: boolean;
  // Échec du chargement des personnages : les joueurs restent affichés
  charactersError?: string;
  onRemoved?: () => void;
};

function describe(character: Character): string {
  return [
    character.race,
    character.class,
    character.level != null && `Niv. ${character.level}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

// Joueurs de la campagne, chacun avec ses personnages. Les personnages d'un
// joueur retiré sont conservés en base mais ne sont plus affichés ici.
export default function CampaignRoster({
  campaign,
  characters,
  canManage = false,
  isLoadingCharacters = false,
  charactersError,
  onRemoved,
}: TCampaignRoster) {
  const players = campaign.memberships ?? [];
  const [toRemove, setToRemove] = useState<TRemovablePlayer | null>(null);

  return (
    <section className="flex flex-col gap-4">
      <h2 className="border-b border-border pb-2 font-display text-lead font-bold text-gold">
        Joueurs et personnages
        {players.length > 0 && (
          <span className="text-muted"> ({players.length})</span>
        )}
      </h2>

      {charactersError && (
        <p role="alert" className="text-body text-error">
          Impossible de charger les personnages : {charactersError}
        </p>
      )}

      {players.length === 0 ? (
        <p className="text-body text-muted">
          Aucun joueur n&apos;a encore rejoint la campagne.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {players.map(({ user }) => {
            const own = characters.filter((c) => c.playerId === user.id);
            return (
              <li key={user.id}>
                <Card className="flex h-full flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold font-display text-label font-bold text-gold"
                      aria-hidden
                    >
                      {user.pseudo.charAt(0).toUpperCase()}
                    </span>
                    <h3 className="min-w-0 flex-1 truncate font-display text-body font-bold text-foreground">
                      {user.pseudo}
                    </h3>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => setToRemove(user)}
                        aria-label={`Retirer ${user.pseudo} de la campagne`}
                        className="cursor-pointer rounded-sm p-0.5 text-muted hover:text-error"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                    )}
                  </div>

                  {charactersError ? null : isLoadingCharacters ? (
                    <p className="text-label text-muted">Chargement…</p>
                  ) : own.length === 0 ? (
                    <p className="text-label text-muted">
                      Pas encore de personnage.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {own.map((character) => {
                        const details = describe(character);
                        return (
                          <li
                            key={character.id}
                            className="rounded-sm border border-border-strong px-3 py-2"
                          >
                            <p className="text-body font-bold text-foreground">
                              {character.name}
                            </p>
                            {details && (
                              <p className="text-label text-muted">{details}</p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <RemovePlayerModal
        campaignId={campaign.id}
        player={toRemove}
        onClose={() => setToRemove(null)}
        onRemoved={onRemoved}
      />
    </section>
  );
}
