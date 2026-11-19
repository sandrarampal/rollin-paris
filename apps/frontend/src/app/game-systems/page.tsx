"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import Button from "@/components/Button";
import Card from "@/components/Card";
import CreateGameSystemModal from "@/components/CreateGameSystemModal";
import Input from "@/components/Input";
import Select from "@/components/Select";
import Tag from "@/components/Tag";
import useGameSystems from "@/hook/useGameSystems";

export default function GameSystemsPage() {
  const { gameSystems, isLoading, error, reload } = useGameSystems();
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // shortcut: filtrage côté client sur toute la liste, à passer côté back si elle grossit beaucoup
  const allTags = [
    ...new Set(
      gameSystems.flatMap((system) => system.tags ?? []).map((tag) => tag.name),
    ),
  ].sort();
  const search = query.trim().toLowerCase();
  const filtered = gameSystems.filter(
    (system) =>
      system.name.toLowerCase().includes(search) &&
      (!selectedTag || system.tags?.some((tag) => tag.name === selectedTag)),
  );

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-h1 font-bold text-gold">
            Systèmes de jeu
          </h1>
          <p className="text-lead text-muted">
            Choisissez un système pour lancer votre campagne.
          </p>
        </div>
        <Button
          content="Ajouter un système"
          variant="gold"
          type="button"
          onClick={() => setIsModalOpen(true)}
        />
      </header>

      <div
        role="search"
        aria-label="Filtrer les systèmes de jeu"
        className="flex flex-col gap-4 sm:flex-row sm:items-end"
      >
        <Input
          type="search"
          label="Nom"
          placeholder="Rechercher un système…"
          icon={<Search />}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <Select
          label="Tag"
          value={selectedTag}
          onChange={(event) => setSelectedTag(event.target.value)}
        >
          <option value="">Tous les tags</option>
          {allTags.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <p className="text-body text-muted">Chargement des systèmes de jeu…</p>
      ) : error ? (
        <p role="alert" className="text-body text-error">
          Impossible de charger les systèmes de jeu : {error.message}
        </p>
      ) : filtered.length === 0 && selectedTag ? (
        // Le filtre de tag peut masquer un système existant : pas d'invitation à le créer
        <p className="text-body text-muted">
          Aucun système de jeu ne correspond à ces filtres.
        </p>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-body text-muted">
            Aucun système de jeu ne correspond. Il n’existe pas encore ?
          </p>
          <Button
            content="L’ajouter"
            variant="dark"
            type="button"
            onClick={() => setIsModalOpen(true)}
          />
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {filtered.map((system) => (
            <li key={system.id}>
              <Card padding="lg" className="flex h-full flex-col gap-3">
                <h2 className="font-display text-lead font-bold text-foreground">
                  {system.name}
                </h2>
                {system.tags && system.tags.length > 0 && (
                  <ul className="flex flex-wrap gap-2" aria-label="Tags">
                    {system.tags.map((tag) => (
                      <li key={tag.id}>
                        <Tag>{tag.name}</Tag>
                      </li>
                    ))}
                  </ul>
                )}
                {system.description && (
                  <p className="text-body text-foreground/80">
                    {system.description}
                  </p>
                )}
                <div className="mt-auto pt-2">
                  <Button
                    content="Créer une campagne"
                    variant="gold"
                    href={`/campaign-opened/new?gameSystemId=${system.id}`}
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <CreateGameSystemModal
        open={isModalOpen}
        defaultName={query.trim()}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => reload()}
      />
    </main>
  );
}
