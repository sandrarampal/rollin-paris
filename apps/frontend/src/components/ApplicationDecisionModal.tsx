import type { ApplicationDecision } from "@/api";
import Button from "@/components/Button";
import Modal, { ModalBody, ModalFooter } from "@/components/Modal";

const DECISION_LABELS: Record<
  ApplicationDecision,
  { title: string; verb: string }
> = {
  ACCEPTED: { title: "Accepter la candidature", verb: "accepter" },
  REJECTED: { title: "Refuser la candidature", verb: "refuser" },
};

type TApplicationDecisionModal = {
  // null : fenêtre fermée
  decision: { pseudo: string; status: ApplicationDecision } | null;
  error: string | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

// Confirmation d'une décision du MJ sur une candidature (définitive côté back)
export default function ApplicationDecisionModal({
  decision,
  error,
  isSubmitting,
  onClose,
  onConfirm,
}: TApplicationDecisionModal) {
  const pseudo = decision?.pseudo ?? "";

  return (
    <Modal
      open={decision !== null}
      onClose={onClose}
      title={decision ? DECISION_LABELS[decision.status].title : ""}
      subtitle={pseudo}
    >
      <ModalBody>
        <p className="text-body">
          Voulez-vous vraiment{" "}
          {decision && DECISION_LABELS[decision.status].verb} la candidature de{" "}
          {pseudo} ? Cette décision est définitive.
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
          onClick={onClose}
        />
        <Button
          content={isSubmitting ? "Enregistrement…" : "Confirmer"}
          variant="gold"
          type="button"
          onClick={onConfirm}
          disabled={isSubmitting}
        />
      </ModalFooter>
    </Modal>
  );
}
