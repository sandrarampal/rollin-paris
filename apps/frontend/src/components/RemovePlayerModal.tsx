"use client";

import { useState } from "react";
import { ApiError, campaignApi } from "@/api";
import Button from "@/components/Button";
import Modal, { ModalBody, ModalFooter } from "@/components/Modal";

export type TRemovablePlayer = { id: string; pseudo: string };

type TRemovePlayerModal = {
  campaignId: string;
  // null : modale fermée
  player: TRemovablePlayer | null;
  onClose: () => void;
  onRemoved?: () => void;
};

export default function RemovePlayerModal({
  campaignId,
  player,
  onClose,
  onRemoved,
}: TRemovePlayerModal) {
  const [error, setError] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const close = () => {
    // Pas de fermeture pendant le retrait : une erreur arrivant après coup
    // resterait en mémoire et s'afficherait à la prochaine ouverture
    if (isRemoving) return;
    setError(null);
    onClose();
  };

  const confirm = async () => {
    if (!player) return;
    setError(null);
    setIsRemoving(true);
    try {
      await campaignApi.removeCampaignMember(campaignId, player.id);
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
    <Modal
      open={player !== null}
      onClose={close}
      title="Retirer le joueur"
      subtitle={player?.pseudo}
    >
      <ModalBody>
        <p className="text-body">
          Voulez-vous vraiment retirer {player?.pseudo} de la campagne ? Sa
          candidature sera refusée, sans possibilité de recandidater, et ses
          inscriptions aux séances à venir seront annulées. Ses personnages et
          les séances passées sont conservés.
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
          disabled={isRemoving}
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
  );
}
