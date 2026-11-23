"use client";

import { useState } from "react";
import { ApiError, userApi } from "@/api";
import Button from "@/components/Button";
import Modal, { ModalBody, ModalFooter } from "@/components/Modal";
import useAuth from "@/hook/useAuth";

export default function DeleteAccountButton() {
  const { logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const close = () => {
    setIsOpen(false);
    setError(null);
  };

  const confirm = async () => {
    setError(null);
    setIsDeleting(true);
    try {
      await userApi.deleteUser();
      // AuthGuard redirige vers /login une fois déconnecté
      await logout();
    } catch (deleteError) {
      const code =
        deleteError instanceof ApiError ? deleteError.code : undefined;
      setError(
        code === "HAS_ACTIVE_CAMPAIGNS"
          ? "Vous menez encore une campagne : terminez-la ou supprimez-la d'abord."
          : code === "HAS_UPCOMING_SESSIONS"
            ? "Vous menez encore une séance à venir : supprimez-la d'abord."
            : "La suppression du compte a échoué.",
      );
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Button
        content="Supprimer mon compte"
        variant="dark"
        type="button"
        onClick={() => setIsOpen(true)}
      />

      <Modal open={isOpen} onClose={close} title="Supprimer mon compte">
        <ModalBody>
          <p className="text-body">
            Voulez-vous vraiment supprimer votre compte ? Cette action est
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
