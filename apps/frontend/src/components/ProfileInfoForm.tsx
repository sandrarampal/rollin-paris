"use client";

import { useState } from "react";
import { type User, userApi } from "@/api";
import Button from "@/components/Button";
import Input from "@/components/Input";
import useAuth from "@/hook/useAuth";
import profileErrorMessage from "@/utils/profileErrorMessage";

export default function ProfileInfoForm({ user }: { user: User }) {
  const { refreshUser } = useAuth();
  const [pseudo, setPseudo] = useState(user.pseudo);
  const [email, setEmail] = useState(user.email);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const emailChanged = email.trim() !== user.email;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setIsSaving(true);
    try {
      await userApi.updateUser({
        pseudo: pseudo.trim(),
        avatarUrl: avatarUrl.trim() || null,
        ...(emailChanged ? { email: email.trim(), currentPassword } : {}),
      });
    } catch (submitError) {
      setError(profileErrorMessage(submitError));
      setIsSaving(false);
      return;
    }

    setCurrentPassword("");
    setSaved(true);
    // Met à jour le pseudo/avatar affichés partout (sidebar, en-tête) ; un
    // échec ici ne remet pas en cause l'enregistrement déjà fait
    await refreshUser().catch(() => undefined);
    setIsSaving(false);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h2 className="font-display text-lead font-bold text-foreground">
        Informations
      </h2>
      <Input
        label="Pseudo"
        value={pseudo}
        onChange={(e) => setPseudo(e.target.value)}
        required
        minLength={2}
      />
      <Input
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      {emailChanged && (
        <Input
          label="Mot de passe actuel"
          hint="Requis pour changer d'email."
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />
      )}
      <Input
        label="Avatar (URL)"
        type="url"
        placeholder="https://…"
        value={avatarUrl}
        onChange={(e) => setAvatarUrl(e.target.value)}
      />
      {error && (
        <p role="alert" className="text-label text-error">
          {error}
        </p>
      )}
      {saved && (
        <p role="status" className="text-label text-foreground">
          Informations enregistrées.
        </p>
      )}
      <div>
        <Button
          content={isSaving ? "Enregistrement…" : "Enregistrer"}
          variant="gold"
          type="submit"
          disabled={isSaving}
        />
      </div>
    </form>
  );
}
