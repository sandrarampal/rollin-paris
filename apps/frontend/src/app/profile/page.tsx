"use client";

import Card from "@/components/Card";
import DeleteAccountButton from "@/components/DeleteAccountButton";
import PasswordForm from "@/components/PasswordForm";
import ProfileInfoForm from "@/components/ProfileInfoForm";
import useAuth from "@/hook/useAuth";

export default function ProfilePage() {
  const { user } = useAuth();

  // AuthGuard redirige vers /login tant qu'il n'y a pas d'utilisateur
  if (!user) return null;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <header className="flex items-center gap-4">
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- URL externe libre, non déclarable dans next.config
          <img
            src={user.avatarUrl}
            alt=""
            className="size-16 shrink-0 rounded-full border border-gold object-cover"
          />
        ) : (
          <span
            className="flex size-16 shrink-0 items-center justify-center rounded-full border border-gold font-display text-h1 font-bold text-gold"
            aria-hidden
          >
            {user.pseudo.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="truncate font-display text-h1 font-bold text-gold">
            {user.pseudo}
          </h1>
          <p className="text-lead text-muted">
            Membre depuis le{" "}
            {new Date(user.createdAt).toLocaleDateString("fr-FR")}
          </p>
        </div>
      </header>

      <Card>
        <ProfileInfoForm user={user} />
      </Card>

      <Card>
        <PasswordForm />
      </Card>

      <section className="flex flex-col gap-3 border-t border-border pt-6">
        <h2 className="font-display text-lead font-bold text-error">
          Supprimer mon compte
        </h2>
        <p className="text-body text-muted">
          Vos personnages, candidatures, questions et séances passées seront
          définitivement supprimés. Les campagnes en cours et séances à venir
          que vous menez doivent d&apos;abord être terminées ou supprimées.
        </p>
        <div>
          <DeleteAccountButton />
        </div>
      </section>
    </main>
  );
}
