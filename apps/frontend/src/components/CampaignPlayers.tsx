"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { ApiError, type Campaign, campaignApi } from "@/api";
import Button from "@/components/Button";
import Modal, { ModalBody, ModalFooter } from "@/components/Modal";

type TPlayer = NonNullable<Campaign["memberships"]>[number]["user"];

type TCampaignPlayers = {
  campaign: Campaign;
  // Vue MJ : permet de retirer un joueur
  canManage?: boolean;
  onRemoved?: () => void;
};

// Joueurs acceptés (les places restantes sont dans CampaignDetailInfos)
export default function CampaignPlayers({
  campaign,
  canManage = false,
  onRemoved,
}: TCampaignPlayers) {
  const players = campaign.memberships ?? [];
  const [toRemove, setToRemove] = useState<TPlayer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const close = () => {
    setToRemove(null);
    setError(null);
  };

  const confirm = async () => {
    if (!toRemove) return;
    setError(null);
    setIsRemoving(true);
    try {
      await campaignApi.removeCampaignMember(campaign.id, toRemove.id);
      close();
      onRemoved?.();
    } catch (removeError) {
      setError(
        removeError instanceof ApiError && removeError.status === 404
          ? "Ce joueur ne fait plus partie de la campagne."
          : "Le joueur n'a pas pu être retiré.",
      );
    } finally {
      setIsRemoving(false);
    }
  };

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

      <Modal
        open={toRemove !== null}
        onClose={close}
        title="Retirer le joueur"
        subtitle={toRemove?.pseudo}
      >
        <ModalBody>
          <p className="text-body">
            Voulez-vous vraiment retirer {toRemove?.pseudo} de la campagne ? Sa
            candidature sera refusée et il ne pourra pas recandidater. Ses
            personnages sont conservés.
          </p>
          {error && (
            <p role="alert" className="text-center text-label text-error">
              {error}
            </p>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            content="Annuler"
            variant="dark"
            type="button"
            onClick={close}
          />
          <Button
            content={isRemoving ? "Retrait…" : "Retirer"}
            variant="gold"
            type="button"
            onClick={confirm}
            disabled={isRemoving}
          />
        </ModalFooter>
      </Modal>
    </section>
  );
}
