"use client";

import { useState } from "react";
import { userApi } from "@/api";
import Button from "@/components/Button";
import Input from "@/components/Input";
import { profileErrorMessage } from "@/components/ProfileInfoForm";

export default function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const mismatch = confirmation !== "" && confirmation !== password;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password !== confirmation) return;
    setError(null);
    setSaved(false);
    setIsSaving(true);
    try {
      await userApi.updateUser({ password, currentPassword });
      setCurrentPassword("");
      setPassword("");
      setConfirmation("");
      setSaved(true);
    } catch (submitError) {
      setError(profileErrorMessage(submitError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h2 className="font-display text-lead font-bold text-gold">
        Mot de passe
      </h2>
      <Input
        label="Mot de passe actuel"
        type="password"
        autoComplete="current-password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        required
      />
      <Input
        label="Nouveau mot de passe"
        hint="8 caractères minimum."
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        minLength={8}
      />
      <Input
        label="Confirmation"
        type="password"
        autoComplete="new-password"
        value={confirmation}
        onChange={(e) => setConfirmation(e.target.value)}
        error={mismatch ? "Les mots de passe ne correspondent pas." : undefined}
        required
      />
      {error && (
        <p role="alert" className="text-label text-error">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="text-label text-foreground">
          Mot de passe modifié.
        </p>
      )}
      <div>
        <Button
          content={isSaving ? "Enregistrement…" : "Changer le mot de passe"}
          variant="gold"
          type="submit"
          disabled={isSaving || mismatch}
        />
      </div>
    </form>
  );
}
