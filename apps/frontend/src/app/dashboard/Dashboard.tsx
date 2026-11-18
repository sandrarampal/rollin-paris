"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { sessionApi, userApi, type ParticipationResponse } from "@/api";
import Button from "@/components/Button";
import Card from "@/components/Card";
import CampaignCard from "@/components/CampaignCard";
import SessionCard from "@/components/SessionCard";
import { getParticipationErrorMessage } from "@/errors/participationError";
import useApiResource from "@/hook/useApiResource";
import useAuth from "@/hook/useAuth";

// Nombre d'éléments affichés par bloc, le reste est derrière « Voir tout »
const PREVIEW = 3;

// CONFIRMED : sans ce filtre, la route renvoie aussi les invitations en
// attente, déjà listées dans leur propre bloc. Le MJ est toujours CONFIRMED.
// PUBLISHED : les brouillons du MJ ne sont pas des séances à venir.
const UPCOMING_QUERY = {
  participationStatus: "CONFIRMED",
  status: "PUBLISHED",
  take: PREVIEW,
} as const;
// Sans page « Voir tout », le bloc liste les invitations jusqu'au maximum
// accepté par le back ; chaque réponse libère une place pour les suivantes
const INVITATIONS_QUERY = {
  participationStatus: "PENDING",
  take: 100,
} as const;

// Fetchers stables pour useApiResource, sans paramètre à transmettre
const fetchMyCampaigns = () => userApi.getMyCampaigns();
const fetchMyApplications = () => userApi.getMyApplications();

export default function Dashboard() {
  const { user } = useAuth();
  const upcoming = useApiResource(UPCOMING_QUERY, userApi.getMySessions);
  const invitations = useApiResource(INVITATIONS_QUERY, userApi.getMySessions);
  const campaigns = useApiResource(null, fetchMyCampaigns);
  const applications = useApiResource(null, fetchMyApplications);

  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [respondError, setRespondError] = useState<string | null>(null);
  // Invitations déjà traitées, masquées sans attendre le rechargement du bloc
  // (sinon leurs boutons redeviennent cliquables entre-temps)
  const [answeredIds, setAnsweredIds] = useState<string[]>([]);

  const respond = async (id: string, status: ParticipationResponse) => {
    setRespondError(null);
    setRespondingId(id);
    try {
      await sessionApi.respondToSession(id, status);
      setAnsweredIds((ids) => [...ids, id]);
      invitations.reload();
      upcoming.reload();
    } catch (error) {
      setRespondError(getParticipationErrorMessage(error));
    } finally {
      setRespondingId(null);
    }
  };

  const pendingInvitations = invitations.data?.items.filter(
    (session) => !answeredIds.includes(session.id),
  );
  const answeredCount =
    (invitations.data?.items.length ?? 0) - (pendingInvitations?.length ?? 0);

  // Des candidatures reçues suffisent à afficher le bloc, même si la liste
  // des campagnes est encore en chargement ou en erreur
  const showApplications =
    !!applications.data?.length ||
    !!campaigns.data?.some((campaign) => campaign.myRole === "GAME_MASTER");

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 md:px-8 md:py-10">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h1 font-bold text-gold">
          Tableau de bord
        </h1>
        {user && (
          <p className="text-lead text-muted">Bienvenue, {user.pseudo}.</p>
        )}
      </header>

      <Section
        title="Invitations à traiter"
        resource={invitations}
        items={pendingInvitations}
        total={
          invitations.data ? invitations.data.total - answeredCount : undefined
        }
        empty="Aucune invitation en attente."
      >
        {(session) => (
          <li key={session.id} className="flex flex-col gap-2">
            <SessionCard session={session} />
            <div className="flex justify-end gap-3">
              <Button
                content="Décliner"
                variant="dark"
                type="button"
                disabled={respondingId !== null}
                onClick={() => respond(session.id, "DECLINED")}
              />
              <Button
                content={
                  respondingId === session.id ? "Enregistrement…" : "Accepter"
                }
                variant="gold"
                type="button"
                disabled={respondingId !== null}
                onClick={() => respond(session.id, "CONFIRMED")}
              />
            </div>
          </li>
        )}
      </Section>
      {respondError && (
        <p role="alert" className="-mt-6 text-body text-error">
          {respondError}
        </p>
      )}

      <Section
        title="Prochaines séances"
        href="/sessions?mine=1"
        resource={upcoming}
        items={upcoming.data?.items}
        total={upcoming.data?.total}
        empty="Aucune séance à venir."
      >
        {(session) => (
          <li key={session.id}>
            <SessionCard session={session} />
          </li>
        )}
      </Section>

      <Section
        title="Mes campagnes"
        resource={campaigns}
        items={campaigns.data}
        empty="Vous ne menez ni ne jouez aucune campagne en cours."
      >
        {(campaign) => (
          <li key={campaign.id}>
            <CampaignCard
              campaign={campaign}
              href={`/campaign-opened/${campaign.id}`}
            />
          </li>
        )}
      </Section>

      {showApplications && (
        <Section
          title="Candidatures reçues"
          resource={applications}
          items={applications.data}
          empty="Aucune candidature en attente."
        >
          {(application) => (
            <li key={application.id}>
              {/* La décision se prend sur la page de la campagne */}
              <Link
                href={`/campaign-opened/${application.campaign.id}`}
                className="group block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
              >
                <Card className="flex flex-col gap-1 transition-colors group-hover:border-gold">
                  <span className="text-lead text-foreground">
                    {application.applicant.pseudo}
                  </span>
                  <span className="text-label text-muted">
                    {application.campaign.name} · le{" "}
                    {new Date(application.createdAt).toLocaleDateString(
                      "fr-FR",
                    )}
                  </span>
                </Card>
              </Link>
            </li>
          )}
        </Section>
      )}
    </main>
  );
}

type TSection<T> = {
  title: string;
  href?: string;
  resource: { isLoading: boolean; error: Error | null };
  items: T[] | null | undefined;
  // Total côté back quand la liste est paginée ; sinon la longueur de `items`
  total?: number;
  empty: string;
  children: (item: T) => React.ReactNode;
};

function Section<T>({
  title,
  href,
  resource: { isLoading, error },
  items,
  total = items?.length ?? 0,
  empty,
  children,
}: TSection<T>) {
  const id = useId();

  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
        <h2 id={id} className="font-display text-lead font-bold text-gold">
          {title}
          {total > 0 && <span className="text-muted"> ({total})</span>}
        </h2>
        {href && total > PREVIEW && (
          <Link href={href} className="text-label text-gold hover:underline">
            Voir tout
          </Link>
        )}
      </div>

      {isLoading && !items ? (
        <p className="text-body text-muted">Chargement…</p>
      ) : error ? (
        <p role="alert" className="text-body text-error">
          Impossible de charger ce bloc : {error.message}
        </p>
      ) : !items?.length ? (
        <p className="text-body text-muted">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {/* Sans page « Voir tout », couper la liste rendrait le reste inaccessible */}
          {(href ? items.slice(0, PREVIEW) : items).map(children)}
        </ul>
      )}
    </section>
  );
}
