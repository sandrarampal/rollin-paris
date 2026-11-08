"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, campaignApi } from "@/api";
import Button from "@/components/Button";
import Input from "@/components/Input";
import Select from "@/components/Select";
import Textarea from "@/components/Textarea";
import useGameSystems from "@/hook/useGameSystems";
import { EXPERIENCE_LEVEL_LABELS } from "@/utils/campaignLabels";
import {
  initialValues,
  type TCampaignErrors,
  type TCampaignValues,
  type TStatus,
  toPayload,
  validate,
} from "./campaignForm";

// Une campagne en pause ou terminée n'a pas de sens à la création
const STATUS_OPTIONS: { value: TStatus; label: string }[] = [
  { value: "OPEN", label: "Ouverte aux candidatures" },
  { value: "CLOSED", label: "Fermée (pas de recrutement)" },
];

export default function CreateCampaignForm() {
  const router = useRouter();
  const { gameSystems, isLoading, error: gameSystemsError } = useGameSystems();

  const [values, setValues] = useState<TCampaignValues>(initialValues);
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
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const campaign = await campaignApi.createCampaign(toPayload(values));
      router.push(`/campaign-opened/${campaign.id}`);
    } catch (error) {
      if (
        error instanceof ApiError &&
        error.status === 404 &&
        error.message.includes("Game System")
      ) {
        setErrors({
          gameSystemId: "Ce système de jeu n'existe plus.",
        });
      } else if (error instanceof ApiError && error.status === 400) {
        setFormError(`Données invalides : ${error.message}`);
      } else {
        setFormError("La création de la campagne a échoué.");
      }
      setIsSubmitting(false);
    }
  };

  return (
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
          {gameSystems.map((gameSystem) => (
            <option key={gameSystem.id} value={gameSystem.id}>
              {gameSystem.name}
            </option>
          ))}
        </Select>

        <Select
          label="Statut"
          name="status"
          value={values.status}
          onChange={handleChange}
        >
          {STATUS_OPTIONS.map((option) => (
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
        <Button content="Annuler" variant="dark" href="/campaign-opened" />
        <Button
          content={isSubmitting ? "Création en cours…" : "Créer la campagne"}
          variant="gold"
          type="submit"
          disabled={isSubmitting}
        />
      </div>
    </form>
  );
}
