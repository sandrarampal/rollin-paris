"use client";

import { useState } from "react";
import { ApiError, type GameSystem, gameSystemApi } from "@/api";
import Button from "@/components/Button";
import Input from "@/components/Input";
import Modal, { ModalBody, ModalFooter } from "@/components/Modal";
import Textarea from "@/components/Textarea";

type TCreateGameSystemModal = {
  open: boolean;
  // Pré-remplit le nom (ex. la recherche qui n'a rien donné)
  defaultName?: string;
  onClose: () => void;
  onCreated: (gameSystem: GameSystem) => void;
};

export default function CreateGameSystemModal({
  open,
  defaultName = "",
  onClose,
  onCreated,
}: TCreateGameSystemModal) {
  const [name, setName] = useState(defaultName);
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  // Réinitialise le formulaire à chaque ouverture
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName(defaultName);
      setDescription("");
      setTags("");
      setNameError(undefined);
      setError(null);
    }
  }

  const close = () => {
    if (!isSubmitting) onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setNameError("Le nom doit contenir au moins 2 caractères.");
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await gameSystemApi.createGameSystem({
        name: name.trim(),
        description: description.trim() || undefined,
        // Le back nettoie et dédoublonne les tags
        tags: tags.split(",").filter((tag) => tag.trim()),
      });
      onCreated(created);
      onClose();
    } catch (createError) {
      if (createError instanceof ApiError && createError.status === 409) {
        setNameError("Un système de jeu porte déjà ce nom.");
      } else {
        setError("La création du système de jeu a échoué.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Nouveau système de jeu">
      <form onSubmit={handleSubmit} noValidate>
        <ModalBody>
          <Input
            label="Nom"
            name="name"
            placeholder="Donjons & Dragons 5e"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setNameError(undefined);
            }}
            error={nameError}
            required
          />
          <Textarea
            label="Description"
            name="description"
            placeholder="Univers, mécaniques, ce qui le rend unique…"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <Input
            label="Tags"
            name="tags"
            placeholder="Fantasy, Médiéval"
            hint="Séparés par des virgules"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
          />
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
            disabled={isSubmitting}
          />
          <Button
            content={isSubmitting ? "Création…" : "Créer"}
            variant="gold"
            type="submit"
            disabled={isSubmitting}
          />
        </ModalFooter>
      </form>
    </Modal>
  );
}
