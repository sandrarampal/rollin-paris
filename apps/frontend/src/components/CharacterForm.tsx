"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type Character, characterApi } from "@/api";
import Button from "@/components/Button";
import Input from "@/components/Input";
import Textarea from "@/components/Textarea";
import {
  fromCharacter,
  initialValues,
  type TCharacterErrors,
  type TCharacterValues,
  type TStatRow,
  toPayload,
  toUpdatePayload,
  validate,
} from "@/utils/characterForm";
import { getCharacterActionError } from "@/utils/characterRules";

type TCharacterForm = {
  campaignId: string;
  // Absent : création ; présent : édition de ce personnage
  character?: Character;
};

export default function CharacterForm({
  campaignId,
  character,
}: TCharacterForm) {
  const router = useRouter();
  const isEdit = character !== undefined;
  const campaignHref = `/campaign-joined/${campaignId}`;

  const [values, setValues] = useState<TCharacterValues>(() =>
    character ? fromCharacter(character) : initialValues,
  );
  const [errors, setErrors] = useState<TCharacterErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const setStats = (update: (stats: TStatRow[]) => TStatRow[]) => {
    setValues((previous) => ({ ...previous, stats: update(previous.stats) }));
    setErrors((previous) => ({ ...previous, stats: undefined }));
  };

  const changeStat = (index: number, field: keyof TStatRow, value: string) =>
    setStats((stats) =>
      stats.map((stat, i) =>
        i === index ? { ...stat, [field]: value } : stat,
      ),
    );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      if (character) {
        await characterApi.updateCharacter(
          toUpdatePayload(values),
          character.id,
        );
      } else {
        await characterApi.createCharacter(toPayload(values, campaignId));
      }
      router.push(campaignHref);
    } catch (error) {
      setFormError(
        getCharacterActionError(error, isEdit ? "update" : "create"),
      );
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="Nom du personnage"
        name="name"
        placeholder="Onyx Brasswick"
        value={values.name}
        onChange={handleChange}
        error={errors.name}
        required
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          label="Classe"
          name="class"
          placeholder="Magicien"
          value={values.class}
          onChange={handleChange}
        />
        <Input
          label="Race"
          name="race"
          placeholder="Gnome"
          value={values.race}
          onChange={handleChange}
        />
        <Input
          label="Niveau"
          name="level"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={values.level}
          onChange={handleChange}
          error={errors.level}
        />
      </div>

      <Textarea
        label="Histoire"
        name="bio"
        placeholder="Origines, motivations, traits de caractère…"
        value={values.bio}
        onChange={handleChange}
      />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-label font-bold text-foreground">
          Caractéristiques
        </legend>
        {values.stats.length === 0 && (
          <p className="text-label text-muted">
            Ajoutez les caractéristiques propres à votre système de jeu (Force,
            Agilité…).
          </p>
        )}
        {values.stats.map((stat, index) => (
          // L'index suffit : les lignes ne sont jamais réordonnées
          <div key={index} className="flex items-center gap-3">
            <Input
              aria-label={`Nom de la caractéristique ${index + 1}`}
              placeholder="Force"
              value={stat.name}
              onChange={(event) =>
                changeStat(index, "name", event.target.value)
              }
              className="flex-1"
            />
            <Input
              aria-label={`Valeur de la caractéristique ${index + 1}`}
              type="number"
              inputMode="numeric"
              placeholder="10"
              value={stat.value}
              onChange={(event) =>
                changeStat(index, "value", event.target.value)
              }
              className="w-24"
            />
            <button
              type="button"
              onClick={() =>
                setStats((stats) => stats.filter((_, i) => i !== index))
              }
              aria-label={`Retirer la caractéristique ${stat.name || index + 1}`}
              className="cursor-pointer rounded-sm p-0.5 text-muted hover:text-error"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ))}
        {errors.stats && (
          <p role="alert" className="text-label text-error">
            {errors.stats}
          </p>
        )}
        <div>
          <Button
            content="Ajouter une caractéristique"
            variant="dark"
            type="button"
            onClick={() =>
              setStats((stats) => [...stats, { name: "", value: "" }])
            }
          />
        </div>
      </fieldset>

      {formError && (
        <p role="alert" className="text-center text-label text-error">
          {formError}
        </p>
      )}

      <div className="flex justify-end gap-3">
        <Button content="Annuler" variant="dark" href={campaignHref} />
        <Button
          content={
            isEdit
              ? isSubmitting
                ? "Enregistrement…"
                : "Enregistrer"
              : isSubmitting
                ? "Création en cours…"
                : "Créer le personnage"
          }
          variant="gold"
          type="submit"
          disabled={isSubmitting}
        />
      </div>
    </form>
  );
}
