"use client";

import { useState } from "react";
import { questionApi, type Campaign, type CampaignQuestion } from "@/api";
import Button from "@/components/Button";
import CampaignQuestionItem from "@/components/CampaignQuestionItem";
import Textarea from "@/components/Textarea";
import { getQuestionErrorMessage } from "@/errors/questionError";
import useApiResource from "@/hook/useApiResource";

type TCampaignQuestions = {
  campaign: Campaign;
  userId?: string;
  isGameMaster: boolean;
};

// Questions publiques des joueurs au MJ, et ses réponses
export default function CampaignQuestions({
  campaign,
  userId,
  isGameMaster,
}: TCampaignQuestions) {
  const { data, isLoading, error, reload } = useApiResource(
    campaign.id,
    questionApi.getCampaignQuestions,
  );
  // Copie locale modifiée après chaque action, pour éviter de recharger la
  // liste ; chaque nouvelle réponse du back (`reload`) la remplace
  const [questions, setQuestions] = useState<CampaignQuestion[]>([]);
  const [source, setSource] = useState(data);
  if (data !== source) {
    setSource(data);
    setQuestions(data ?? []);
  }

  const [draft, setDraft] = useState("");
  const [askError, setAskError] = useState<string | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  // Erreur d'une question disparue au rechargement : affichée ici, l'item
  // qui l'aurait affichée n'existant plus
  const [notice, setNotice] = useState<string | null>(null);

  // Le back refuse les questions du MJ et celles sur une campagne non ouverte
  const canAsk = !!userId && !isGameMaster && campaign.status === "OPEN";

  const handleAsk = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setAskError(null);
    setNotice(null);
    setIsAsking(true);
    try {
      const question = await questionApi.askQuestion(campaign.id, text);
      setQuestions((previous) => [question, ...previous]);
      setDraft("");
    } catch (submitError) {
      setAskError(getQuestionErrorMessage(submitError, "ask"));
    } finally {
      setIsAsking(false);
    }
  };

  const handleOutdated = (message?: string) => {
    setNotice(message ?? null);
    reload();
  };

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-lead font-bold text-foreground">
        Questions au MJ
      </h2>

      {canAsk && (
        <form onSubmit={handleAsk} noValidate className="flex flex-col gap-3">
          <Textarea
            label="Poser une question"
            name="question"
            rows={3}
            placeholder="Une question sur la campagne, le système, le lieu… Elle sera visible par tous."
            maxLength={1000}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          {askError && (
            <p role="alert" className="text-label text-error">
              {askError}
            </p>
          )}
          <div className="flex justify-end">
            <Button
              content={isAsking ? "Envoi en cours…" : "Envoyer"}
              variant="gold"
              type="submit"
              disabled={isAsking || !draft.trim()}
            />
          </div>
        </form>
      )}

      {notice && (
        <p role="alert" className="text-label text-error">
          {notice}
        </p>
      )}
      {/* Les questions déjà chargées restent affichées si un rechargement échoue */}
      {error && (
        <p role="alert" className="text-body text-error">
          Impossible de charger les questions : {error.message}
        </p>
      )}

      {isLoading ? (
        <p className="text-body text-muted">Chargement des questions…</p>
      ) : error && !data ? null : questions.length === 0 ? (
        <p className="text-body text-muted">
          Aucune question pour le moment.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {questions.map((question) => (
            <li key={question.id}>
              <CampaignQuestionItem
                question={question}
                userId={userId}
                isGameMaster={isGameMaster}
                onUpdated={(next) =>
                  setQuestions((previous) =>
                    previous.map((item) => (item.id === next.id ? next : item)),
                  )
                }
                onDeleted={(id) =>
                  setQuestions((previous) =>
                    previous.filter((item) => item.id !== id),
                  )
                }
                onOutdated={handleOutdated}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
