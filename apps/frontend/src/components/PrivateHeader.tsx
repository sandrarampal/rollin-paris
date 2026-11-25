"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import Button from "@/components/Button";
import SearchBar from "@/components/SearchBar";
import useAuth from "@/hook/useAuth";

export default function PrivateHeader() {
  const { user } = useAuth();
  // Sur la page des annonces, le filtre « Nom » fait déjà la recherche
  const showSearch = usePathname() !== "/campaign-opened";
  // Sur téléphone, la recherche est repliée derrière une icône
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (searchOpen) searchRef.current?.querySelector("input")?.focus();
  }, [searchOpen]);

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3">
        <Link
          href="/dashboard"
          className="font-display text-h1 font-bold text-gold"
        >
          Rollin&apos; Paris
        </Link>

        {/* Sur mobile, la recherche passe sur sa propre ligne, une fois ouverte */}
        {showSearch && (
          <div
            ref={searchRef}
            id="recherche"
            className={`order-last w-full sm:order-0 sm:block sm:max-w-md sm:flex-1 ${
              searchOpen ? "" : "hidden"
            }`}
          >
            <SearchBar />
          </div>
        )}

        <div className="flex items-center gap-2">
          {showSearch && (
            <button
              type="button"
              onClick={() => setSearchOpen((open) => !open)}
              aria-expanded={searchOpen}
              aria-controls="recherche"
              aria-label={
                searchOpen ? "Fermer la recherche" : "Rechercher une campagne"
              }
              className="flex size-11 cursor-pointer items-center justify-center rounded-sm text-muted transition-colors hover:text-gold sm:hidden"
            >
              {searchOpen ? (
                <X className="size-5" aria-hidden />
              ) : (
                <Search className="size-5" aria-hidden />
              )}
            </button>
          )}
          {user && (
            <Link
              href="/profile"
              aria-label="Mon profil"
              title={user.pseudo}
              className="rounded-full transition-opacity hover:opacity-80 max-sm:p-1.5"
            >
              <Avatar user={user} className="size-8 text-label" />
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
