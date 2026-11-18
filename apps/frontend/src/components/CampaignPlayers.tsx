"use client";

import { X } from "lucide-react";
import { useState } from "react";
import type { Campaign } from "@/api";
import RemovePlayerModal, {
  type TRemovablePlayer,
} from "@/components/RemovePlayerModal";

type TCampaignPlayers = {
  campaign: Campaign;
  canManage?: boolean;
  onRemoved?: () => void;
};

export default function CampaignPlayers({
  campaign,
  canManage = false,
  onRemoved,
}: TCampaignPlayers) {
  const players = campaign.memberships ?? [];
  const [toRemove, setToRemove] = useState<TRemovablePlayer | null>(null);

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-lead font-bold text-foreground">
        Joueurs
      </h2>

      {players.length === 0 ? (
        <p className="text-body text-muted">
          Aucun joueur n&apos;a encore rejoint la campagne.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {players.map(({ user }) => (
            <li
              key={user.id}
              className="flex items-center gap-2 rounded-sm border border-border-strong py-1 pr-3 pl-1"
            >
              <span
                className="flex size-6 shrink-0 items-center justify-center rounded-full border border-gold font-display text-caption font-bold text-gold"
                aria-hidden
              >
                {user.pseudo.charAt(0).toUpperCase()}
              </span>
              <span className="text-body text-foreground">{user.pseudo}</span>
              {canManage && (
                <button
                  type="button"
                  onClick={() => setToRemove(user)}
                  aria-label={`Retirer ${user.pseudo} de la campagne`}
                  className="-mr-1 cursor-pointer rounded-sm p-0.5 text-muted hover:text-error"
                >
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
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
