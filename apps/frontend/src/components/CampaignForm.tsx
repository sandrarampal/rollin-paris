"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, type Campaign, campaignApi, type GameSystem } from "@/api";
import Button from "@/components/Button";
import CreateGameSystemModal from "@/components/CreateGameSystemModal";
import Input from "@/components/Input";
import Select from "@/components/Select";
import Textarea from "@/components/Textarea";
import useGameSystems from "@/hook/useGameSystems";
import { EXPERIENCE_LEVEL_LABELS } from "@/utils/campaignLabels";
import {
  fromCampaign,
  initialValues,
  type TCampaignErrors,
  type TCampaignValues,
  type TStatus,
  toPayload,
  toUpdatePayload,
  validate,
} from "@/utils/campaignForm";

const STATUS_OPTIONS: { value: TStatus; label: string }[] = [
  { value: "OPEN", label: "Ouverte aux candidatures" },
  { value: "CLOSED", label: "Fermée (pas de recrutement)" },
  { value: "PAUSED", label: "En pause" },
  { value: "COMPLETED", label: "Terminée" },
];

// Une campagne en pause ou terminée n'a pas de sens à la création
const CREATE_STATUSES: TStatus[] = ["OPEN", "CLOSED"];

const MAX_PLAYERS_BELOW_MEMBERS =
  "Retirez d'abord des joueurs : la campagne en compte davantage.";

type TCampaignForm = {
  // Absente : création ; présente : édition de cette campagne
  campaign?: Campaign;
  // Création : système pré-sélectionné (lien depuis la page des systèmes)
  defaultGameSystemId?: string;
};

export default function CampaignForm({
  campaign,
  defaultGameSystemId = "",
}: TCampaignForm) {
  const router = useRouter();
  const {
    gameSystems,
    isLoading,
    error: gameSystemsError,
    reload: reloadGameSystems,
  } = useGameSystems();
  const [isGameSystemModalOpen, setIsGameSystemModalOpen] = useState(false);
  // Système créé via la modale : affiché avant (ou sans) le rechargement de la liste
  const [createdGameSystem, setCreatedGameSystem] = useState<GameSystem>();
  const gameSystemOptions =
    createdGameSystem &&
    !gameSystems.some((system) => system.id === createdGameSystem.id)
      ? [...gameSystems, createdGameSystem]
      : gameSystems;
  const isEdit = campaign !== undefined;
  const statusOptions = isEdit
    ? STATUS_OPTIONS
    : STATUS_OPTIONS.filter((option) => CREATE_STATUSES.includes(option.value));
  const playersCount = campaign?.memberships?.length ?? 0;

  const [values, setValues] = useState<TCampaignValues>(() =>
    campaign
      ? fromCampaign(campaign)
      : { ...initialValues, gameSystemId: defaultGameSystemId },
  );
  const [errors, setErrors] = useState<TCampaignErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validationErrors = validate(values);
    // Le back refuse aussi, mais on évite l'aller-retour quand on connaît les joueurs
    if (
      !validationErrors.maxPlayers &&
      values.maxPlayers &&
      Number(values.maxPlayers) < playersCount
    ) {
      validationErrors.maxPlayers = MAX_PLAYERS_BELOW_MEMBERS;
    }
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const saved = campaign
        ? await campaignApi.updateCampaign(toUpdatePayload(values), campaign.id)
        : await campaignApi.createCampaign(toPayload(values));
      router.push(`/campaign-opened/${saved.id}`);
    } catch (error) {
      if (error instanceof ApiError && error.code === "GAME_SYSTEM_NOT_FOUND") {
        setErrors({
          gameSystemId: "Ce système de jeu n'existe plus.",
        });
      } else if (isEdit && error instanceof ApiError && error.status === 404) {
        // Seul autre 404 possible en édition : la campagne a été supprimée entre-temps
        setFormError("Cette campagne n'existe plus.");
      } else if (
        error instanceof ApiError &&
        error.code === "MAX_PLAYERS_BELOW_MEMBERS"
      ) {
        setErrors({ maxPlayers: MAX_PLAYERS_BELOW_MEMBERS });
      } else if (error instanceof ApiError && error.status === 400) {
        setFormError(`Données invalides : ${error.message}`);
      } else if (error instanceof ApiError && error.status === 403) {
        setFormError("Seul le MJ peut modifier cette campagne.");
      } else {
        setFormError(
          isEdit
            ? "La modification de la campagne a échoué."
            : "La création de la campagne a échoué.",
        );
      }
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <Input
          label="Nom de la campagne"
          name="name"
          placeholder="La Malédiction de Strahd"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Select
              label="Système de jeu"
              name="gameSystemId"
              value={values.gameSystemId}
              onChange={handleChange}
              disabled={isLoading}
              error={
                gameSystemsError
                  ? "Impossible de charger les systèmes de jeu"
                  : errors.gameSystemId
              }
              required
            >
              <option value="" disabled>
                {isLoading ? "Chargement…" : "Choisir un système"}
              </option>
              {gameSystemOptions.map((gameSystem) => (
                <option key={gameSystem.id} value={gameSystem.id}>
                  {gameSystem.name}
                </option>
              ))}
            </Select>
            <button
              type="button"
              onClick={() => setIsGameSystemModalOpen(true)}
              className="self-start text-label text-gold underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
            >
              Système absent de la liste ? L’ajouter
            </button>
          </div>

          <Select
            label="Statut"
            name="status"
            value={values.status}
            onChange={handleChange}
            hint={
              isEdit && values.status !== "OPEN"
                ? "Les candidatures en attente seront refusées."
                : undefined
            }
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Niveau"
            name="experienceLevel"
            value={values.experienceLevel}
            onChange={handleChange}
          >
            <option value="">Non précisé</option>
            {Object.entries(EXPERIENCE_LEVEL_LABELS).map(([level, label]) => (
              <option key={level} value={level}>
                {label}
              </option>
            ))}
          </Select>

          <Input
            label="Joueurs max"
            name="maxPlayers"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            placeholder="5"
            value={values.maxPlayers}
            onChange={handleChange}
            error={errors.maxPlayers}
          />

          <Input
            label="Durée de session"
            name="sessionDurationHours"
            type="number"
            inputMode="decimal"
            min={0.5}
            step={0.5}
            placeholder="4"
            hint="En heures"
            value={values.sessionDurationHours}
            onChange={handleChange}
            error={errors.sessionDurationHours}
          />
        </div>

        <Textarea
          label="Description"
          name="description"
          placeholder="Univers, ton, fréquence des séances, ce que vous attendez des joueurs…"
          value={values.description}
          onChange={handleChange}
        />

        {formError && (
          <p role="alert" className="text-center text-label text-error">
            {formError}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <Button
            content="Annuler"
            variant="dark"
            href={
              campaign ? `/campaign-opened/${campaign.id}` : "/campaign-opened"
            }
          />
          <Button
            content={
              isEdit
                ? isSubmitting
                  ? "Enregistrement…"
                  : "Enregistrer"
                : isSubmitting
                  ? "Création en cours…"
                  : "Créer la campagne"
            }
            variant="gold"
            type="submit"
            disabled={isSubmitting}
          />
        </div>
      </form>

      {/* Hors du <form> : la modale contient son propre formulaire */}
      <CreateGameSystemModal
        open={isGameSystemModalOpen}
        onClose={() => setIsGameSystemModalOpen(false)}
        onCreated={(gameSystem) => {
          setCreatedGameSystem(gameSystem);
          reloadGameSystems();
          setValues((previous) => ({
            ...previous,
            gameSystemId: gameSystem.id,
          }));
          setErrors((previous) => ({ ...previous, gameSystemId: undefined }));
        }}
      />
    </>
  );
}
