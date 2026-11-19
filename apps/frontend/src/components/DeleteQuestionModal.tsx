"use client";

import { useState } from "react";
import { ApiError, questionApi, type CampaignQuestion } from "@/api";
import Button from "@/components/Button";
import Modal, { ModalBody, ModalFooter } from "@/components/Modal";
import {
  getQuestionErrorMessage,
  isOutdatedQuestionError,
} from "@/errors/questionError";

type TDeleteQuestionModal = {
  open: boolean;
  question: CampaignQuestion;
  onClose: () => void;
  onDeleted: (id: string) => void;
  onOutdated: (message?: string) => void;
};

export default function DeleteQuestionModal({
  open,
  question,
  onClose,
  onDeleted,
  onOutdated,
}: TDeleteQuestionModal) {
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const close = () => {
    // Pas de fermeture pendant la suppression : un échec arrivant après coup
    // ne serait jamais affiché
    if (isDeleting) return;
    setError(null);
    onClose();
  };

  const confirm = async () => {
    setError(null);
    setIsDeleting(true);
    try {
      await questionApi.deleteQuestion(question.id);
      onClose();
      onDeleted(question.id);
    } catch (deleteError) {
      // Déjà supprimée ailleurs : le résultat voulu est atteint
      if (deleteError instanceof ApiError && deleteError.status === 404) {
        onClose();
        onDeleted(question.id);
        return;
      }
      setError(getQuestionErrorMessage(deleteError, "delete"));
      if (isOutdatedQuestionError(deleteError)) onOutdated();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Supprimer la question"
      subtitle={question.author.pseudo}
    >
      <ModalBody>
        <p className="text-body">
          Voulez-vous vraiment supprimer cette question
          {question.answer !== null && " et sa réponse"} ? Cette action est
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
          disabled={isDeleting}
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
  );
}
