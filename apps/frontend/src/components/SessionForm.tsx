"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sessionApi } from "@/api";
import Button from "@/components/Button";
import Input from "@/components/Input";
import LocationFreeSlots from "@/components/LocationFreeSlots";
import Select from "@/components/Select";
import Textarea from "@/components/Textarea";
import useAuth from "@/hook/useAuth";
import useCampaigns from "@/hook/useCampaigns";
import useGameSystems from "@/hook/useGameSystems";
import useLocations from "@/hook/useLocations";
import type { TFreeRange } from "@/utils/freeRanges";
import { toDateKey, toTimeKey } from "@/utils/sessionLabels";
import {
  initialValues,
  type TSessionErrors,
  type TSessionStatus,
  type TSessionValues,
  toPayload,
  toSubmitErrors,
  validate,
} from "@/utils/sessionForm";

const STATUS_OPTIONS: { value: TSessionStatus; label: string }[] = [
  { value: "DRAFT", label: "Brouillon (visible par vous seul)" },
  { value: "PUBLISHED", label: "Publiée" },
];

type TSessionForm = {
  // Campagne pré-sélectionnée (création depuis la page d'une campagne)
  campaignId?: string;
};

export default function SessionForm({ campaignId = "" }: TSessionForm) {
  const router = useRouter();
  const { user, isLoading: isLoadingUser } = useAuth();
  const {
    gameSystems,
    isLoading: isLoadingSystems,
    error: systemsError,
  } = useGameSystems();
  const {
    locations,
    isLoading: isLoadingLocations,
    error: locationsError,
  } = useLocations();
  // shortcut: pas de filtre par MJ côté back, on filtre toutes les campagnes ici ; ajouter un filtre gameMasterId au back si la liste grossit
  const {
    campaigns,
    isLoading: isLoadingCampaigns,
    error: campaignsError,
  } = useCampaigns();
  const myCampaigns = campaigns.filter((c) => c.gameMasterId === user?.id);

  const [rawValues, setValues] = useState<TSessionValues>({
    ...initialValues,
    campaignId,
  });
  const isLoadingMyCampaigns = isLoadingUser || isLoadingCampaigns;
  const isMyCampaign = (id: string) =>
    myCampaigns.some((campaign) => campaign.id === id);
  // Campagne de l'URL dont on n'est pas MJ (ou liste en échec) : traitée en
  // one-shot, pour que l'état corresponde à ce qu'affiche le select. Gardée
  // tant qu'on ne sait pas
  const isCampaignUnknown =
    !isLoadingMyCampaigns &&
    rawValues.campaignId !== "" &&
    !isMyCampaign(rawValues.campaignId);
  const values = isCampaignUnknown
    ? { ...rawValues, campaignId: "" }
    : rawValues;
  const [errors, setErrors] = useState<TSessionErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Incrémenté après un refus lié au lieu : recharge les créneaux libres
  const [slotsVersion, setSlotsVersion] = useState(0);
  const isOneShot = !values.campaignId;
  // Annuler ne renvoie vers la campagne de l'URL que si on en est le MJ
  const cancelHref =
    campaignId && isMyCampaign(campaignId)
      ? `/campaign-opened/${campaignId}`
      : "/sessions";

  const handleChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const handlePickRange = ({ startsAt, endsAt }: TFreeRange) => {
    const date = toDateKey(startsAt);
    // Une plage qui passe minuit ne tient pas sur une journée : fin à choisir
    const endsSameDay = toDateKey(endsAt) === date;
    setValues((previous) => ({
      ...previous,
      date,
      startTime: toTimeKey(startsAt),
      endTime: endsSameDay ? toTimeKey(endsAt) : "",
    }));
    setErrors((previous) => ({
      ...previous,
      date: undefined,
      startTime: undefined,
      endTime: endsSameDay
        ? undefined
        : "Ce créneau continue le lendemain : choisissez une fin avant minuit.",
      locationId: undefined,
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const session = await sessionApi.createSession(toPayload(values));
      router.push(`/sessions/${session.id}`);
    } catch (error) {
      const { fields, form } = toSubmitErrors(error, !isOneShot);
      setErrors(fields);
      if (fields.locationId) setSlotsVersion((version) => version + 1);
      setFormError(form);
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="Titre de la séance"
        name="title"
        placeholder="Le château de Ravenloft"
        value={values.title}
        onChange={handleChange}
        error={errors.title}
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Campagne"
          name="campaignId"
          value={values.campaignId}
          onChange={handleChange}
          disabled={isLoadingMyCampaigns}
          error={
            campaignsError
              ? "Impossible de charger vos campagnes"
              : errors.campaignId
          }
          hint={
            isOneShot
              ? undefined
              : "Les joueurs de la campagne seront invités automatiquement."
          }
        >
          <option value="">One-shot (hors campagne)</option>
          {myCampaigns.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              {campaign.name}
            </option>
          ))}
        </Select>

        {isOneShot && (
          <Select
            label="Système de jeu"
            name="gameSystemId"
            value={values.gameSystemId}
            onChange={handleChange}
            disabled={isLoadingSystems}
            error={
              systemsError
                ? "Impossible de charger les systèmes de jeu"
                : errors.gameSystemId
            }
            required
          >
            <option value="" disabled>
              {isLoadingSystems ? "Chargement…" : "Choisir un système"}
            </option>
            {gameSystems.map((gameSystem) => (
              <option key={gameSystem.id} value={gameSystem.id}>
                {gameSystem.name}
              </option>
            ))}
          </Select>
        )}
      </div>

      <Input
        label="Thème"
        name="theme"
        placeholder="Horreur gothique"
        value={values.theme}
        onChange={handleChange}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Lieu"
          name="locationId"
          value={values.locationId}
          onChange={handleChange}
          disabled={isLoadingLocations}
          error={
            locationsError
              ? "Impossible de charger les lieux"
              : errors.locationId
          }
          required
        >
          <option value="" disabled>
            {isLoadingLocations ? "Chargement…" : "Choisir un lieu"}
          </option>
          {locations.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name} ({location.city})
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
          hint={isOneShot ? undefined : "Par défaut, celui de la campagne"}
          value={values.maxPlayers}
          onChange={handleChange}
          error={errors.maxPlayers}
        />
      </div>

      {values.locationId && (
        <LocationFreeSlots
          key={slotsVersion}
          locationId={values.locationId}
          onPick={handlePickRange}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          label="Date"
          name="date"
          type="date"
          value={values.date}
          onChange={handleChange}
          error={errors.date}
          required
        />
        <Input
          label="Début"
          name="startTime"
          type="time"
          value={values.startTime}
          onChange={handleChange}
          error={errors.startTime}
          required
        />
        <Input
          label="Fin"
          name="endTime"
          type="time"
          value={values.endTime}
          onChange={handleChange}
          error={errors.endTime}
          required
        />
      </div>

      <Textarea
        label="Précisions sur le lieu"
        name="locationNote"
        placeholder="Table du fond, sonnez à l'interphone…"
        value={values.locationNote}
        onChange={handleChange}
      />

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

      {formError && (
        <p role="alert" className="text-center text-label text-error">
          {formError}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <Button content="Annuler" variant="dark" href={cancelHref} />
        <Button
          content={isSubmitting ? "Création en cours…" : "Créer la séance"}
          variant="gold"
          type="submit"
          disabled={isSubmitting}
        />
      </div>
    </form>
  );
}
