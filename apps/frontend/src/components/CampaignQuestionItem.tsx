"use client";

import { useState } from "react";
import { questionApi, type CampaignQuestion } from "@/api";
import Button from "@/components/Button";
import Card from "@/components/Card";
import DeleteQuestionModal from "@/components/DeleteQuestionModal";
import Textarea from "@/components/Textarea";
import {
  getQuestionErrorMessage,
  isOutdatedQuestionError,
  type QuestionAction,
} from "@/errors/questionError";

type Mode = "view" | "edit" | "answer";

type TCampaignQuestionItem = {
  question: CampaignQuestion;
  userId?: string;
  isGameMaster: boolean;
  onUpdated: (question: CampaignQuestion) => void;
  onDeleted: (id: string) => void;
  // Appelé quand le back signale que la question a changé entre-temps ;
  // `message` est affiché par le parent, l'item pouvant disparaître
  onOutdated: (message?: string) => void;
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("fr-FR");

export default function CampaignQuestionItem({
  question,
  userId,
  isGameMaster,
  onUpdated,
  onDeleted,
  onOutdated,
}: TCampaignQuestionItem) {
  const [mode, setMode] = useState<Mode>("view");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const isAuthor = userId === question.authorId;
  // Une question répondue est figée : la réponse ne correspondrait plus
  const canEdit = isAuthor && question.answer === null;
  const canDelete = isAuthor || isGameMaster;

  const start = (next: Exclude<Mode, "view">) => {
    setError(null);
    setDraft(next === "edit" ? question.question : (question.answer ?? ""));
    setMode(next);
  };

  const cancel = () => {
    setMode("view");
    setError(null);
  };

  const run = async (
    action: QuestionAction,
    call: () => Promise<CampaignQuestion>,
  ) => {
    setError(null);
    setIsSubmitting(true);
    try {
      onUpdated(await call());
      setMode("view");
    } catch (submitError) {
      const message = getQuestionErrorMessage(submitError, action);
      if (isOutdatedQuestionError(submitError)) {
        // L'action n'est plus possible : on ferme l'éditeur et on recharge
        setMode("view");
        onOutdated(message);
      } else {
        setError(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    if (mode === "edit") {
      run("edit", () => questionApi.updateQuestion(question.id, text));
    } else if (mode === "answer") {
      run("answer", () => questionApi.answerQuestion(question.id, text));
    }
  };

  const editor = mode !== "view" && (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      <Textarea
        label={mode === "edit" ? "Votre question" : "Votre réponse"}
        name={mode}
        rows={3}
        maxLength={mode === "edit" ? 1000 : 2000}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        autoFocus
        // Curseur en fin de texte pour compléter le brouillon pré-rempli
        onFocus={(event) => {
          const end = event.currentTarget.value.length;
          event.currentTarget.setSelectionRange(end, end);
        }}
      />
      {error && (
        <p role="alert" className="text-label text-error">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <Button
          content="Annuler"
          variant="dark"
          type="button"
          onClick={cancel}
          disabled={isSubmitting}
        />
        <Button
          content={isSubmitting ? "Enregistrement…" : "Enregistrer"}
          variant="gold"
          type="submit"
          disabled={isSubmitting || !draft.trim()}
        />
      </div>
    </form>
  );

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className="text-label text-muted">
          {question.author.pseudo} · le {formatDate(question.createdAt)}
        </span>
        {mode === "edit" ? (
          editor
        ) : (
          <p className="whitespace-pre-line text-body text-foreground">
            {question.question}
          </p>
        )}
      </div>

      {mode === "answer" ? (
        <div className="border-l-2 border-gold pl-3">{editor}</div>
      ) : question.answer !== null ? (
        <div className="flex flex-col gap-1 border-l-2 border-gold pl-3">
          <span className="text-label text-gold">
            Réponse du MJ
            {question.answeredAt && ` · le ${formatDate(question.answeredAt)}`}
          </span>
          <p className="whitespace-pre-line text-body text-foreground/80">
            {question.answer}
          </p>
        </div>
      ) : (
        <p className="text-body text-muted">En attente de réponse du MJ.</p>
      )}

      {mode === "view" && (canEdit || canDelete || isGameMaster) && (
        <div className="flex flex-wrap justify-end gap-3">
          {canDelete && (
            <Button
              content="Supprimer"
              variant="dark"
              onClick={() => setIsDeleteOpen(true)}
            />
          )}
          {canEdit && (
            <Button
              content="Modifier"
              variant="dark"
              onClick={() => start("edit")}
            />
          )}
          {isGameMaster && (
            <Button
              content={
                question.answer === null ? "Répondre" : "Modifier la réponse"
              }
              variant="gold"
              onClick={() => start("answer")}
            />
          )}
        </div>
      )}

      <DeleteQuestionModal
        open={isDeleteOpen}
        question={question}
        onClose={() => setIsDeleteOpen(false)}
        onDeleted={onDeleted}
        onOutdated={onOutdated}
      />
    </Card>
  );
}
