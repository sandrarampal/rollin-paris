"use client";

import { Check, ChevronRight, Crown, Dices, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { sessionApi, userApi, type ParticipationResponse } from "@/api";
import Button from "@/components/Button";
import Card from "@/components/Card";
import CampaignCard from "@/components/CampaignCard";
import SessionBadges from "@/components/SessionBadges";
import SessionCard from "@/components/SessionCard";
import { getParticipationErrorMessage } from "@/errors/participationError";
import useApiResource from "@/hook/useApiResource";
import useAuth from "@/hook/useAuth";
import {
  APPLICATION_STATUS_BADGES,
  CAMPAIGN_ROLE_LABELS,
  CAMPAIGN_STATUS_LABELS,
} from "@/utils/campaignLabels";
import {
  formatDayLabel,
  formatSessionSeats,
  formatTimeRange,
} from "@/utils/sessionLabels";
import type { SentApplication, SessionSummary } from "@/api";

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
const fetchMySentApplications = () => userApi.getMySentApplications();

// Candidatures envoyées affichées : toutes celles en attente d'abord, puis les
// décisions les plus récentes, dans la limite de SENT_PREVIEW lignes
const SENT_PREVIEW = 5;
const pickSentApplications = (applications: SentApplication[]) =>
  [
    ...applications.filter((application) => application.status === "PENDING"),
    ...applications.filter((application) => application.status !== "PENDING"),
  ].slice(0, SENT_PREVIEW);

export default function Dashboard() {
  const { user } = useAuth();
  const upcoming = useApiResource(UPCOMING_QUERY, userApi.getMySessions);
  const invitations = useApiResource(INVITATIONS_QUERY, userApi.getMySessions);
  const campaigns = useApiResource(null, fetchMyCampaigns);
  const applications = useApiResource(null, fetchMyApplications);
  const sentApplications = useApiResource(null, fetchMySentApplications);

  const [respondingId, setRespondingId] = useState<string | null>(null);
  const [respondError, setRespondError] = useState<string | null>(null);
  // Invitations auxquelles l'utilisateur vient de répondre : la carte est
  // remplacée par une confirmation (sans attendre le rechargement du bloc,
  // sinon ses boutons redeviennent cliquables entre-temps)
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answeredIds = answers.map((answer) => answer.session.id);
  // Message lu par les lecteurs d'écran, et confirmation à focaliser
  const [announcement, setAnnouncement] = useState("");
  const [focusId, setFocusId] = useState<string | null>(null);

  useEffect(() => {
    if (focusId) document.getElementById(answerElementId(focusId))?.focus();
  }, [focusId, answers]);

  const respond = async (
    session: SessionSummary,
    status: ParticipationResponse,
  ) => {
    setRespondError(null);
    setRespondingId(session.id);
    try {
      await sessionApi.respondToSession(session.id, status);
      setAnswers((current) => [
        ...current.filter((answer) => answer.session.id !== session.id),
        { session, status },
      ]);
      setAnnouncement(getAnswerMessage({ session, status }));
      setFocusId(session.id);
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

  const invitationCount = invitations.data
    ? invitations.data.total - answeredCount
    : 0;
  const applicationCount = applications.data?.length ?? 0;
  const todoCount = invitationCount + applicationCount;
  const todoLoading =
    (invitations.isLoading && !invitations.data) ||
    (applications.isLoading && !applications.data);
  const todoError = !!invitations.error || !!applications.error;
  // Le bloc reste affiché tant qu'une confirmation de réponse y figure
  const hasTodoBlock = todoCount > 0 || todoError || answers.length > 0;

  // Compte tout neuf : ni séance, ni campagne, ni candidature, rien à traiter.
  // On propose alors les deux chemins (jouer / mener) plutôt que des blocs vides
  const isNewUser =
    !todoLoading &&
    !hasTodoBlock &&
    upcoming.data?.total === 0 &&
    campaigns.data?.length === 0 &&
    sentApplications.data?.length === 0;

  // La prochaine séance a son propre bloc, les suivantes restent en liste
  const [nextSession, ...laterSessions] = upcoming.data?.items ?? [];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 md:px-8 md:py-10">
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h1 font-bold text-gold">
          Tableau de bord
        </h1>
        {user && (
          <p className="text-lead text-muted">Bienvenue, {user.pseudo}.</p>
        )}
        {!todoLoading && !hasTodoBlock && !isNewUser && (
          // Rien en attente : une ligne discrète plutôt qu'un bloc vide
          <p className="mt-2 flex items-center gap-2 text-body text-muted">
            <Check className="size-4 shrink-0 text-success" aria-hidden />
            {showApplications
              ? "Rien à traiter : aucune invitation ni candidature en attente."
              : "Rien à traiter : aucune invitation en attente."}
          </p>
        )}
      </header>

      {nextSession && <NextSession session={nextSession} />}

      {todoLoading ? (
        <p className="text-body text-muted">Chargement…</p>
      ) : !hasTodoBlock ? null : (
        <TodoSection count={todoCount}>
          {(invitationCount > 0 || invitations.error || answers.length > 0) && (
            <TodoGroup
              title="Invitations à des séances"
              count={invitationCount}
              error={invitations.error}
              onRetry={invitations.reload}
            >
              {answers.map((answer) => (
                <AnswerConfirmation
                  key={answer.session.id}
                  answer={answer}
                  disabled={respondingId !== null}
                  onChangeMind={() =>
                    respond(
                      answer.session,
                      answer.status === "CONFIRMED" ? "DECLINED" : "CONFIRMED",
                    )
                  }
                />
              ))}
              {pendingInvitations?.map((session) => (
                <li key={session.id}>
                  <SessionCard
                    session={session}
                    titleAs="h4"
                    actions={
                      <>
                        <Button
                          content="Décliner"
                          variant="dark"
                          type="button"
                          disabled={respondingId !== null}
                          onClick={() => respond(session, "DECLINED")}
                        />
                        <Button
                          content={
                            respondingId === session.id
                              ? "Enregistrement…"
                              : "Accepter"
                          }
                          variant="gold"
                          type="button"
                          disabled={respondingId !== null}
                          onClick={() => respond(session, "CONFIRMED")}
                        />
                      </>
                    }
                  />
                </li>
              ))}
            </TodoGroup>
          )}
          {respondError && (
            <p role="alert" className="text-body text-error">
              {respondError}
            </p>
          )}

          {(applications.error ||
            (showApplications && applicationCount > 0)) && (
            <TodoGroup
              title="Candidatures reçues"
              count={applicationCount}
              error={applications.error}
              onRetry={applications.reload}
            >
              {applications.data?.map((application) => (
                <li key={application.id}>
                  {/* La décision se prend sur la page de la campagne */}
                  <Link
                    href={`/campaign-opened/${application.campaign.id}`}
                    className="group block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
                  >
                    <Card className="flex flex-wrap items-center justify-between gap-3 transition-colors group-hover:border-gold">
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="font-display text-lead font-bold wrap-anywhere text-foreground">
                          {application.applicant.pseudo}
                        </span>
                        <span className="text-label text-muted">
                          {application.campaign.name} · le{" "}
                          {new Date(application.createdAt).toLocaleDateString(
                            "fr-FR",
                          )}
                        </span>
                      </div>
                      <span className="flex items-center gap-1 text-label text-gold">
                        Examiner
                        <ChevronRight className="size-4" aria-hidden />
                      </span>
                    </Card>
                  </Link>
                </li>
              ))}
            </TodoGroup>
          )}
        </TodoSection>
      )}

      {isNewUser ? (
        <GettingStarted />
      ) : (
        <>
          {nextSession ? (
            laterSessions.length > 0 && (
              <Section
                title="Ensuite"
                href="/sessions?mine=1"
                resource={upcoming}
                items={laterSessions}
                total={(upcoming.data?.total ?? 1) - 1}
                empty=""
              >
                {(session) => (
                  <li key={session.id}>
                    <SessionCard session={session} />
                  </li>
                )}
              </Section>
            )
          ) : (
            <Section
              title="Prochaines séances"
              href="/sessions?mine=1"
              resource={upcoming}
              items={upcoming.data?.items}
              total={upcoming.data?.total}
              empty="Aucune séance à venir."
              emptyAction={{
                label: "Voir les séances ouvertes",
                href: "/sessions",
              }}
            >
              {(session) => (
                <li key={session.id}>
                  <SessionCard session={session} />
                </li>
              )}
            </Section>
          )}

          {(sentApplications.error || !!sentApplications.data?.length) && (
            <Section
              title="Mes candidatures"
              resource={sentApplications}
              items={
                sentApplications.data &&
                pickSentApplications(sentApplications.data)
              }
              total={sentApplications.data?.length}
              empty=""
            >
              {(application) => (
                <li key={application.id}>
                  <SentApplicationRow application={application} />
                </li>
              )}
            </Section>
          )}

          <Section
            title="Mes campagnes"
            resource={campaigns}
            items={campaigns.data}
            empty="Vous ne menez ni ne jouez aucune campagne en cours."
            emptyAction={{
              label: "Parcourir les annonces",
              href: "/campaign-opened",
            }}
          >
            {(campaign) => (
              <li key={campaign.id}>
                <CampaignCard
                  campaign={campaign}
                  href={`/campaign-joined/${campaign.id}`}
                  badges={[
                    CAMPAIGN_ROLE_LABELS[campaign.myRole],
                    CAMPAIGN_STATUS_LABELS[campaign.status],
                  ]}
                  showGameMaster={campaign.myRole !== "GAME_MASTER"}
                />
              </li>
            )}
          </Section>
        </>
      )}
    </main>
  );
}

type TSection<T> = {
  title: string;
  href?: string;
  resource: { isLoading: boolean; error: Error | null; reload: () => void };
  items: T[] | null | undefined;
  // Total côté back quand la liste est paginée ; sinon la longueur de `items`
  total?: number;
  empty: string;
  // Prochaine étape proposée quand le bloc est vide
  emptyAction?: { label: string; href: string };
  children: (item: T) => React.ReactNode;
};

function Section<T>({
  title,
  href,
  resource: { isLoading, error, reload },
  items,
  total = items?.length ?? 0,
  empty,
  emptyAction,
  children,
}: TSection<T>) {
  const id = useId();

  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
        <h2
          id={id}
          className="font-display text-lead font-bold text-foreground"
        >
          {title}
          {total > 0 && <span className="text-muted"> ({total})</span>}
        </h2>
        {href && total > Math.min(items?.length ?? 0, PREVIEW) && (
          <Link href={href} className="text-label text-gold hover:underline">
            Voir tout
          </Link>
        )}
      </div>

      {isLoading && !items ? (
        <p className="text-body text-muted">Chargement…</p>
      ) : error ? (
        <LoadError onRetry={reload} />
      ) : !items?.length ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-body text-muted">{empty}</p>
          {emptyAction && (
            <Link
              href={emptyAction.href}
              className="flex items-center gap-1 rounded-sm text-body text-gold underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-gold"
            >
              {emptyAction.label}
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {/* Sans page « Voir tout », couper la liste rendrait le reste inaccessible */}
          {(href ? items.slice(0, PREVIEW) : items).map(children)}
        </ul>
      )}
    </section>
  );
}

// Bloc des actions en attente (invitations, candidatures), en tête de page
function TodoSection({
  count,
  children,
}: {
  count: number;
  children: React.ReactNode;
}) {
  const id = useId();

  return (
    <section aria-labelledby={id} className="flex flex-col gap-6">
      <div className="flex items-center gap-3 border-b border-border-strong pb-2">
        <h2
          id={id}
          className="font-display text-lead font-bold text-foreground"
        >
          À traiter
        </h2>
        {count > 0 && (
          <span className="flex min-w-6 items-center justify-center rounded-full bg-gold px-2 text-label font-bold text-background">
            {count}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

type TTodoGroup = {
  title: string;
  count: number;
  error: Error | null;
  onRetry: () => void;
  children: React.ReactNode;
};

function TodoGroup({ title, count, error, onRetry, children }: TTodoGroup) {
  const id = useId();

  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-3">
      <h3 id={id} className="text-label tracking-wider text-muted uppercase">
        {title}
        {count > 0 && ` (${count})`}
      </h3>
      {error ? (
        <LoadError onRetry={onRetry} />
      ) : (
        <ul className="flex flex-col gap-4">{children}</ul>
      )}
    </div>
  );
}

// Erreur de chargement d'un bloc : message lisible et nouvelle tentative
function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p role="alert" className="text-body text-error">
        Ce bloc n&apos;a pas pu être chargé.
      </p>
      <Button
        content="Réessayer"
        variant="dark"
        type="button"
        onClick={onRetry}
      />
    </div>
  );
}

// Bloc mis en avant : la prochaine séance, avec sa date en grand
function NextSession({ session }: { session: SessionSummary }) {
  const headingId = useId();
  const titleId = useId();
  const start = new Date(session.startsAt);
  const plaque = {
    weekday: start.toLocaleDateString("fr-FR", { weekday: "short" }),
    day: start.getDate(),
    month: start.toLocaleDateString("fr-FR", { month: "short" }),
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <h2
        id={headingId}
        className="border-b border-border pb-2 font-display text-lead font-bold text-foreground"
      >
        Prochaine séance
      </h2>
      <Link
        href={`/sessions/${session.id}`}
        aria-labelledby={titleId}
        className="group block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
      >
        <div className="flex flex-col gap-5 rounded-sm border border-border-strong bg-surface-raised p-5 shadow-[0_16px_40px_-20px_rgb(0_0_0/0.8)] transition-colors group-hover:border-gold sm:flex-row sm:items-center sm:gap-6 md:p-6">
          <div
            aria-hidden
            className="flex w-20 shrink-0 flex-col items-center rounded-sm border border-gold py-2 text-gold"
          >
            <span className="font-display text-tag tracking-wider uppercase">
              {plaque.weekday}
            </span>
            <span className="font-display text-stat leading-none font-bold">
              {plaque.day}
            </span>
            <span className="font-display text-tag tracking-wider uppercase">
              {plaque.month}
            </span>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className="font-display text-h1 font-bold text-foreground">
              {formatDayLabel(start)}
              <span className="text-muted"> · </span>
              {formatTimeRange(session.startsAt, session.endsAt)}
            </p>
            <h3
              id={titleId}
              className="font-display text-lead font-bold text-gold"
            >
              {session.title}
            </h3>
            <SessionBadges session={session} />
            <dl className="mt-1 flex flex-wrap gap-x-6 gap-y-2 text-body">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0 text-gold" aria-hidden />
                <dt className="sr-only">Lieu</dt>
                <dd className="text-foreground">
                  {session.location.name} · {session.location.city}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <Users className="size-4 shrink-0 text-gold" aria-hidden />
                <dt className="sr-only">Joueurs</dt>
                <dd className="text-foreground">
                  {formatSessionSeats(session.seats)}
                </dd>
              </div>
            </dl>
          </div>

          <ChevronRight
            className="hidden size-6 shrink-0 text-muted transition-colors group-hover:text-gold sm:block"
            aria-hidden
          />
        </div>
      </Link>
    </section>
  );
}

type Answer = { session: SessionSummary; status: ParticipationResponse };

const answerElementId = (sessionId: string) => `reponse-${sessionId}`;

const getAnswerMessage = ({ session, status }: Answer): string =>
  status === "CONFIRMED"
    ? `Vous participez à « ${session.title} » : ${formatDayLabel(new Date(session.startsAt))}, ${formatTimeRange(session.startsAt, session.endsAt)}.`
    : `Vous avez décliné « ${session.title} ».`;

// Remplace la carte d'une invitation à laquelle l'utilisateur vient de répondre
function AnswerConfirmation({
  answer,
  disabled,
  onChangeMind,
}: {
  answer: Answer;
  disabled: boolean;
  onChangeMind: () => void;
}) {
  const accepted = answer.status === "CONFIRMED";

  return (
    <li
      id={answerElementId(answer.session.id)}
      tabIndex={-1}
      className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border bg-surface px-[18px] py-3 outline-none focus-visible:ring-2 focus-visible:ring-gold"
    >
      <p className="flex min-w-0 items-center gap-2 text-body text-foreground">
        <Check
          className={`size-4 shrink-0 ${accepted ? "text-success" : "text-muted"}`}
          aria-hidden
        />
        {getAnswerMessage(answer)}
      </p>
      <Button
        content="Changer d'avis"
        variant="dark"
        type="button"
        disabled={disabled}
        onClick={onChangeMind}
      />
    </li>
  );
}

// Une candidature envoyée : la campagne, la date et où en est la demande
function SentApplicationRow({ application }: { application: SentApplication }) {
  const badge = APPLICATION_STATUS_BADGES[application.status];
  // Acceptée : le joueur est membre, il va sur sa page de campagne
  const href =
    application.status === "ACCEPTED"
      ? `/campaign-joined/${application.campaign.id}`
      : `/campaign-opened/${application.campaign.id}`;

  return (
    <Link
      href={href}
      className="group block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
    >
      <Card className="flex flex-wrap items-center gap-3 transition-colors group-hover:border-gold">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-display text-lead font-bold wrap-anywhere text-foreground">
            {application.campaign.name}
          </span>
          <span className="text-label text-muted">
            Envoyée le{" "}
            {new Date(application.createdAt).toLocaleDateString("fr-FR")}
          </span>
        </div>
        <span
          className={`rounded-sm border px-2 py-0.5 font-display text-tag tracking-wider uppercase ${badge.className}`}
        >
          {badge.label}
        </span>
        <ChevronRight
          className="size-5 shrink-0 text-muted transition-colors group-hover:text-gold"
          aria-hidden
        />
      </Card>
    </Link>
  );
}

// Premier passage : deux chemins, jouer ou mener une partie
function GettingStarted() {
  const id = useId();
  const paths = [
    {
      icon: Dices,
      title: "Trouver une table",
      text: "Parcourez les annonces de campagnes et les séances ouvertes, posez vos questions au MJ, puis candidatez.",
      primary: { label: "Parcourir les annonces", href: "/campaign-opened" },
      secondary: { label: "Voir les séances ouvertes", href: "/sessions" },
    },
    {
      icon: Crown,
      title: "Mener une partie",
      text: "Publiez une campagne ou un one\u2011shot, répondez aux candidatures et planifiez vos séances dans un lieu public.",
      primary: { label: "Créer une campagne", href: "/campaign-opened/new" },
    },
  ];

  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2
        id={id}
        className="border-b border-border pb-2 font-display text-lead font-bold text-foreground"
      >
        Pour commencer
      </h2>
      <p className="text-body text-muted">
        De l&apos;annonce à la table, vous suivrez ici vos candidatures, vos
        campagnes et vos prochaines séances.
      </p>
      <div className="grid rounded-sm border border-border-strong bg-surface md:grid-cols-2">
        {paths.map(({ icon: Icon, title, text, primary, secondary }, index) => (
          <div
            key={title}
            className={`flex flex-col gap-3 p-5 md:p-6 ${
              index > 0
                ? "border-t border-border md:border-t-0 md:border-l"
                : ""
            }`}
          >
            <h3 className="flex items-center gap-2 font-display text-lead font-bold text-foreground">
              <Icon className="size-5 shrink-0 text-gold" aria-hidden />
              {title}
            </h3>
            <p className="text-body text-foreground/85">{text}</p>
            <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
              <Button
                content={primary.label}
                variant={index === 0 ? "gold" : "dark"}
                href={primary.href}
              />
              {secondary && (
                <Link
                  href={secondary.href}
                  className="flex items-center gap-1 rounded-sm text-body text-gold underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-gold"
                >
                  {secondary.label}
                  <ChevronRight className="size-4" aria-hidden />
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
