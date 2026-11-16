"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { ApiError, campaignApi, type Campaign } from "@/api";
import Button from "@/components/Button";
import Modal, { ModalBody, ModalFooter } from "@/components/Modal";
import Textarea from "@/components/Textarea";
import { getApplicationErrorMessage } from "@/errors/applicationError";

type TCampaignApplication = {
  campaign: Campaign;
};

export default function CampaignApplication({
  campaign,
}: TCampaignApplication) {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const close = () => {
    setIsOpen(false);
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await campaignApi.applyToCampaign(
        campaign.id,
        message.trim() || undefined,
      );
      setIsSent(true);
      close();
    } catch (submitError) {
      // Candidature déjà existante (ex. envoyée avant un rechargement) : même état que si on venait de l'envoyer
      if (
        submitError instanceof ApiError &&
        submitError.code === "ALREADY_APPLIED"
      ) {
        setIsSent(true);
        close();
        return;
      }
      setError(getApplicationErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSent) {
    return (
      <p
        role="status"
        className="flex items-center justify-center gap-1.5 text-body text-success"
      >
        <Check className="size-4" aria-hidden />
        Candidature envoyée ! Le MJ va l&apos;examiner.
      </p>
    );
  }

  return (
    <div className="flex justify-center">
      <Button
        content="S'inscrire à la campagne"
        variant="gold"
        onClick={() => {
          // Une erreur arrivée après fermeture ne doit pas s'afficher à la réouverture
          setError(null);
          setIsOpen(true);
        }}
      />

      <Modal
        open={isOpen}
        onClose={close}
        title="Candidature"
        subtitle={campaign.name}
      >
        <form onSubmit={handleSubmit} noValidate>
          <ModalBody>
            <Textarea
              label="Message au MJ (optionnel)"
              name="message"
              placeholder="Présentez-vous : votre expérience, vos disponibilités, ce qui vous attire dans cette campagne…"
              maxLength={2000}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />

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
              content={isSubmitting ? "Envoi en cours…" : "Envoyer"}
              variant="gold"
              type="submit"
              disabled={isSubmitting}
            />
          </ModalFooter>
        </form>
      </Modal>
    </div>
  );
}
