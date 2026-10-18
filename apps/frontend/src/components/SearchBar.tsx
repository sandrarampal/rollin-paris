"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Input from "@/components/Input";

type TSearchBar = {
  className?: string;
};

// La recherche porte sur les annonces de campagnes : la saisie est transmise
// à leur page via le paramètre q
export default function SearchBar({ className = "" }: TSearchBar) {
  const [query, setQuery] = useState("");
  const router = useRouter();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = query.trim();
    router.push(
      trimmed
        ? `/campaign-announcement?q=${encodeURIComponent(trimmed)}`
        : "/campaign-announcement",
    );
  };

  return (
    <form role="search" onSubmit={handleSubmit} className={className}>
      <Input
        type="search"
        name="q"
        aria-label="Rechercher une campagne"
        placeholder="Rechercher une campagne…"
        icon={<Search />}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
    </form>
  );
}
