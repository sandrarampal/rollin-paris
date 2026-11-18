"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { type Character, characterApi } from "@/api";
import Button from "@/components/Button";
import Modal, { ModalBody, ModalFooter } from "@/components/Modal";
import { getCharacterActionError } from "@/utils/characterRules";

type TDeleteCharacterButton = { character: Character; redirectTo: string };

export default function DeleteCharacterButton({
  character,
  redirectTo,
}: TDeleteCharacterButton) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const close = () => {
    if (isDeleting) return;
    setIsOpen(false);
    setError(null);
  };

  const confirm = async () => {
    setError(null);
    setIsDeleting(true);
    try {
      await characterApi.deleteCharacter(character.id);
      router.push(redirectTo);
    } catch (deleteError) {
      setError(getCharacterActionError(deleteError, "delete"));
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Button
        content="Supprimer le personnage"
        variant="dark"
        type="button"
        onClick={() => setIsOpen(true)}
      />

      <Modal
        open={isOpen}
        onClose={close}
        title="Supprimer le personnage"
        subtitle={character.name}
      >
        <ModalBody>
          <p className="text-body">
            Voulez-vous vraiment supprimer ce personnage ? Cette action est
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
    </>
  );
}
