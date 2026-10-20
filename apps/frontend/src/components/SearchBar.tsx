"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Input from "@/components/Input";

const CAMPAIGNS_PATH = "/campaign-opened";

type TSearchBar = {
  className?: string;
};

type TSearchForm = TSearchBar & {
  query: string;
  onQueryChange?: (query: string) => void;
  onSubmit?: (event: React.FormEvent<HTMLFormElement>) => void;
};

function SearchForm({
  className = "",
  query,
  onQueryChange,
  onSubmit,
}: TSearchForm) {
  return (
    <form role="search" onSubmit={onSubmit} className={className}>
      <Input
        type="search"
        name="q"
        aria-label="Rechercher une campagne"
        placeholder="Rechercher une campagne…"
        icon={<Search />}
        value={query}
        readOnly={!onQueryChange}
        onChange={(event) => onQueryChange?.(event.target.value)}
      />
    </form>
  );
}

// La recherche porte sur les campagnes ouvertes : la saisie est transmise
// à leur page via le paramètre q
function SearchBarContent({ className }: TSearchBar) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const isOnCampaigns = pathname === CAMPAIGNS_PATH;
  const urlQuery = isOnCampaigns ? (searchParams.get("q") ?? "") : "";

  const [query, setQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);

  // Resynchronise la saisie quand q change depuis la page (filtre Nom,
  // Réinitialiser) ou quand on quitte la page des campagnes
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Sur la page des campagnes, on conserve les autres filtres actifs
    const params = new URLSearchParams(
      isOnCampaigns ? searchParams.toString() : undefined,
    );
    const trimmed = query.trim();
    if (trimmed) params.set("q", trimmed);
    else params.delete("q");

    const search = params.toString();
    router.push(search ? `${CAMPAIGNS_PATH}?${search}` : CAMPAIGNS_PATH);
  };

  return (
    <SearchForm
      className={className}
      query={query}
      onQueryChange={setQuery}
      onSubmit={handleSubmit}
    />
  );
}

// useSearchParams doit être sous un <Suspense> pour le prérendu
export default function SearchBar({ className }: TSearchBar) {
  return (
    <Suspense fallback={<SearchForm className={className} query="" />}>
      <SearchBarContent className={className} />
    </Suspense>
  );
}
