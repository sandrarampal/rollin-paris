"use client";

import Avatar from "@/components/Avatar";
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
        <Avatar user={user} className="size-16 text-h1" />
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
        <PasswordForm email={user.email} />
      </Card>

      <section className="flex flex-col gap-3 border-t border-border pt-6">
        <h2 className="font-display text-lead font-bold text-error">
          Supprimer mon compte
        </h2>
        <p className="text-body text-muted">
          Vos personnages, candidatures, questions et participations seront
          définitivement supprimés. Les campagnes terminées et séances passées
          que vous avez menées restent visibles pour leurs joueurs, sans MJ.
          Les campagnes en cours et séances à venir que vous menez doivent
          d&apos;abord être terminées ou supprimées.
        </p>
        <div>
          <DeleteAccountButton />
        </div>
      </section>
    </main>
  );
}
