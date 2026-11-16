"use client";

import { useState } from "react";
import {
  campaignApi,
  type ApplicationDecision,
  type CampaignApplication,
  type CampaignApplicationWithApplicant,
} from "@/api";
import Button from "@/components/Button";
import Card from "@/components/Card";
import Modal, { ModalBody, ModalFooter } from "@/components/Modal";
import { getDecisionErrorMessage } from "@/errors/decisionError";
import useApiResource from "@/hook/useApiResource";

const STATUS_BADGES: Record<
  CampaignApplication["status"],
  { label: string; className: string }
> = {
  PENDING: { label: "En attente", className: "border-gold text-gold" },
  ACCEPTED: { label: "Acceptée", className: "border-success text-success" },
  REJECTED: { label: "Refusée", className: "border-error text-error" },
};

const DECISION_LABELS: Record<
  ApplicationDecision,
  { title: string; verb: string }
> = {
  ACCEPTED: { title: "Accepter la candidature", verb: "accepter" },
  REJECTED: { title: "Refuser la candidature", verb: "refuser" },
};

// Vue MJ : liste des candidatures d'une campagne et décision
export default function CampaignApplicationsManager({
  campaignId,
  onDecided,
}: {
  campaignId: string;
  // Appelé après une décision, pour rafraîchir joueurs et places restantes
  onDecided?: () => void;
}) {
  const { data, isLoading, error } = useApiResource(
    campaignId,
    campaignApi.getCampaignApplications,
  );
  // Décisions prises depuis le chargement, pour éviter de recharger la liste
  const [decided, setDecided] = useState<
    Record<string, CampaignApplicationWithApplicant>
  >({});
  const [pending, setPending] = useState<{
    application: CampaignApplicationWithApplicant;
    status: ApplicationDecision;
  } | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const open = (
    application: CampaignApplicationWithApplicant,
    status: ApplicationDecision,
  ) => {
    // Une erreur arrivée après fermeture ne doit pas s'afficher à la réouverture
    setDecisionError(null);
    setPending({ application, status });
  };

  const close = () => {
    setPending(null);
    setDecisionError(null);
  };

  const confirm = async () => {
    if (!pending) return;
    setDecisionError(null);
    setIsSubmitting(true);
    try {
      const updated = await campaignApi.decideApplication(
        pending.application.id,
        pending.status,
      );
      setDecided((previous) => ({ ...previous, [updated.id]: updated }));
      close();
      if (updated.status === "ACCEPTED") onDecided?.();
    } catch (submitError) {
      setDecisionError(getDecisionErrorMessage(submitError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const applications = (data ?? []).map((app) => decided[app.id] ?? app);
  const pseudo = pending?.application.applicant.pseudo ?? "";

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-lead font-bold text-foreground">
        Candidatures
      </h2>

      {isLoading ? (
        <p className="text-body text-muted">Chargement des candidatures…</p>
      ) : error ? (
        <p role="alert" className="text-body text-error">
          Impossible de charger les candidatures : {error.message}
        </p>
      ) : applications.length === 0 ? (
        <p className="text-body text-muted">
          Aucune candidature pour le moment.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {applications.map((application) => {
            const badge = STATUS_BADGES[application.status];
            const name = application.applicant.pseudo;
            return (
              <li key={application.id}>
                <Card className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold font-display text-label font-bold text-gold"
                      aria-hidden
                    >
                      {name.charAt(0).toUpperCase()}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-lead text-foreground">
                        {name}
                      </span>
                      <span className="text-label text-muted">
                        Le{" "}
                        {new Date(application.createdAt).toLocaleDateString(
                          "fr-FR",
                        )}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-sm border px-2 py-0.5 font-display text-tag uppercase tracking-wider ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  {application.message ? (
                    <p className="whitespace-pre-line text-body text-foreground/80">
                      {application.message}
                    </p>
                  ) : (
                    <p className="text-body text-muted">Pas de message.</p>
                  )}

                  {application.status === "PENDING" && (
                    <div className="flex justify-end gap-3">
                      <Button
                        content="Refuser"
                        variant="dark"
                        onClick={() => open(application, "REJECTED")}
                      />
                      <Button
                        content="Accepter"
                        variant="gold"
                        onClick={() => open(application, "ACCEPTED")}
                      />
                    </div>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={pending !== null}
        onClose={close}
        title={pending ? DECISION_LABELS[pending.status].title : ""}
        subtitle={pseudo}
      >
        <ModalBody>
          <p className="text-body">
            Voulez-vous vraiment{" "}
            {pending && DECISION_LABELS[pending.status].verb} la candidature de{" "}
            {pseudo} ? Cette décision est définitive.
          </p>
          {decisionError && (
            <p role="alert" className="text-center text-label text-error">
              {decisionError}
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
            content={isSubmitting ? "Enregistrement…" : "Confirmer"}
            variant="gold"
            type="button"
            onClick={confirm}
            disabled={isSubmitting}
          />
        </ModalFooter>
      </Modal>
    </section>
  );
}
