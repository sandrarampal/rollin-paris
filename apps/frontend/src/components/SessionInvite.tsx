"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { sessionApi, userApi, type SessionDetail } from "@/api";
import Button from "@/components/Button";
import Input from "@/components/Input";
import { getParticipationErrorMessage } from "@/errors/participationError";
import useApiResource from "@/hook/useApiResource";
import { isActiveParticipation } from "@/utils/sessionLabels";

const MIN_QUERY_LENGTH = 2;

// Hors du composant : useApiResource attend un fetcher stable
const searchPlayers = (pseudo: string) =>
  pseudo.length < MIN_QUERY_LENGTH
    ? Promise.resolve([])
    : userApi.searchUsers(pseudo);

type TSessionInvite = {
  session: SessionDetail;
  onInvited: () => void;
};

// Le MJ invite un joueur : il pourra s'inscrire, même hors de la campagne
export default function SessionInvite({ session, onInvited }: TSessionInvite) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [invitingId, setInvitingId] = useState<string | null>(null);

  // Une requête par pause de frappe, pas une par touche
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isLoading } = useApiResource(debouncedQuery, searchPlayers);

  // Déjà invités ou inscrits (le MJ compris) : rien à proposer
  const taken = new Set(
    session.participants
      .filter(isActiveParticipation)
      .map((p) => p.user.id),
  );
  const results = (data ?? []).filter((u) => !taken.has(u.id));
  const isSearching = debouncedQuery.length >= MIN_QUERY_LENGTH;

  const invite = async (playerId: string) => {
    setError(null);
    setInvitingId(playerId);
    try {
      await sessionApi.inviteToSession(session.id, playerId);
      setQuery("");
      onInvited();
    } catch (inviteError) {
      setError(getParticipationErrorMessage(inviteError));
    } finally {
      setInvitingId(null);
    }
  };

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-lead font-bold text-foreground">
        Inviter un joueur
      </h2>
      <Input
        type="search"
        id="session-invite"
        aria-label="Rechercher un joueur par pseudo"
        placeholder="Rechercher un joueur par pseudo…"
        icon={<Search />}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      {isSearching &&
        (isLoading ? (
          <p className="text-label text-muted">Recherche…</p>
        ) : results.length === 0 ? (
          <p className="text-label text-muted">Aucun joueur trouvé.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {results.map((u) => (
              <li
                key={u.id}
                className="flex items-center justify-between gap-3 rounded-sm border border-border-strong py-1 pr-1 pl-3"
              >
                <span className="text-body text-foreground">{u.pseudo}</span>
                <Button
                  content={invitingId === u.id ? "Invitation…" : "Inviter"}
                  variant="gold"
                  type="button"
                  onClick={() => invite(u.id)}
                  disabled={invitingId !== null}
                />
              </li>
            ))}
          </ul>
        ))}

      {error && (
        <p role="alert" className="text-label text-error">
          {error}
        </p>
      )}
    </section>
  );
}
