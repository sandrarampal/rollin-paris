"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, type Campaign, campaignApi } from "@/api";
import Button from "@/components/Button";
import Modal, { ModalBody, ModalFooter } from "@/components/Modal";

export default function DeleteCampaignButton({
  campaign,
}: {
  campaign: Campaign;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const close = () => {
    setIsOpen(false);
    setError(null);
  };

  const confirm = async () => {
    setError(null);
    setIsDeleting(true);
    try {
      await campaignApi.deleteCampaign(campaign.id);
      router.push("/campaign-opened");
    } catch (deleteError) {
      setError(
        deleteError instanceof ApiError && deleteError.status === 403
          ? "Seul le MJ peut supprimer cette campagne."
          : "La suppression de la campagne a échoué.",
      );
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Button
        content="Supprimer la campagne"
        variant="dark"
        type="button"
        onClick={() => setIsOpen(true)}
      />

      <Modal
        open={isOpen}
        onClose={close}
        title="Supprimer la campagne"
        subtitle={campaign.name}
      >
        <ModalBody>
          <p className="text-body">
            Voulez-vous vraiment supprimer cette campagne ? Cette action est
            définitive.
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
            content={isDeleting ? "Suppression…" : "Supprimer"}
            variant="gold"
            type="button"
            onClick={confirm}
            disabled={isDeleting}
          />
        </ModalFooter>
      </Modal>
    </>
  );
}
