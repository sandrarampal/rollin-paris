"use client";

import { Check } from "lucide-react";
import { useRef, useState } from "react";
import { campaignApi, type Campaign } from "@/api";
import Button from "@/components/Button";
import Textarea from "@/components/Textarea";
import { getApplicationErrorMessage } from "@/components/applicationError";

type TCampaignApplication = {
  campaign: Campaign;
};

// Bouton d'inscription + modale de candidature (inspirée de modal-reservation)
export default function CampaignApplication({
  campaign,
}: TCampaignApplication) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // shortcut: perdu au rechargement (aucune route ne dit si on a déjà candidaté), le back renvoie alors 409
  const [isSent, setIsSent] = useState(false);

  const close = () => dialogRef.current?.close();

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
        onClick={() => dialogRef.current?.showModal()}
      />

      <dialog
        ref={dialogRef}
        aria-labelledby="application-title"
        onClose={() => setError(null)}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-sm border border-border-strong bg-surface text-foreground backdrop:bg-black/70"
      >
        <form onSubmit={handleSubmit} noValidate>
          <header className="flex flex-col gap-1 border-b border-border p-4">
            <h2
              id="application-title"
              className="font-display text-h1 font-bold text-gold"
            >
              Candidature
            </h2>
            <p className="text-body">{campaign.name}</p>
          </header>

          <div className="flex flex-col gap-4 p-4">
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
          </div>

          <footer className="grid grid-cols-2 gap-3 border-t border-border p-4">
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
          </footer>
        </form>
      </dialog>
    </div>
  );
}
