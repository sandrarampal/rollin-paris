"use client";

import Link from "next/link";
import Button from "@/components/Button";
import NotificationsButton from "@/components/NotificationsButton";
import SearchBar from "@/components/SearchBar";
import useAuth from "@/hook/useAuth";

export default function PrivateHeader() {
  const { user } = useAuth();

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3">
        <Link
          href="/dashboard"
          className="font-display text-h1 font-bold text-gold"
        >
          Rollin&apos; Paris
        </Link>

        {/* Sur mobile, la recherche passe sur sa propre ligne */}
        <SearchBar className="order-last w-full sm:order-0 sm:max-w-md sm:flex-1" />

        <div className="flex items-center gap-2">
          <NotificationsButton />
          {user && (
            <Link
              href="/profile"
              aria-label="Mon profil"
              title={user.pseudo}
              className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gold font-display text-label font-bold text-gold transition-opacity hover:opacity-80"
            >
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- URL externe libre
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                user.pseudo.charAt(0).toUpperCase()
              )}
            </Link>
          )}
          <Button
            content="Nouvelle campagne"
            variant="gold"
            href="/campaign-opened/new"
          />
        </div>
      </div>
    </header>
  );
}
