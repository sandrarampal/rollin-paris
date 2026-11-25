"use client";

import {
  CalendarDays,
  Check,
  ChevronRight,
  Crown,
  Dices,
  MapPin,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import {
  campaignApi,
  sessionApi,
  userApi,
  type ApplicationDecision,
  type ParticipationResponse,
  type ReceivedApplication,
} from "@/api";
import ApplicationDecisionModal from "@/components/ApplicationDecisionModal";
import Button from "@/components/Button";
import Card from "@/components/Card";
import CampaignCard from "@/components/CampaignCard";
import SessionBadges from "@/components/SessionBadges";
import SessionCard from "@/components/SessionCard";
import { getDecisionErrorMessage } from "@/errors/decisionError";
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
const pickSentApplications = (
  applications: SentApplication[],
  showAll: boolean,
) => {
  const ordered = [
    ...applications.filter((application) => application.status === "PENDING"),
    ...applications.filter((application) => application.status !== "PENDING"),
  ];
  return showAll ? ordered : ordered.slice(0, SENT_PREVIEW);
};

export default function Dashboard() {
  const { user } = useAuth();
  const upcoming = useApiResource(UPCOMING_QUERY, userApi.getMySessions);
  const invitations = useApiResource(INVITATIONS_QUERY, userApi.getMySessions);
  const campaigns = useApiResource(null, fetchMyCampaigns);
  const applications = useApiResource(null, fetchMyApplications);
  const sentApplications = useApiResource(null, fetchMySentApplications);
  // Au-delà de SENT_PREVIEW lignes, le reste se déplie sur place
  const [showAllSent, setShowAllSent] = useState(false);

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

  // Candidatures reçues décidées depuis le tableau de bord (décision définitive)
  const [decisions, setDecisions] = useState<Decision[]>([]);
  const decidedIds = decisions.map((decision) => decision.application.id);
  const [pendingDecision, setPendingDecision] = useState<Decision | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [isDeciding, setIsDeciding] = useState(false);

  useEffect(() => {
    if (focusId) document.getElementById(focusId)?.focus();
  }, [focusId, answers, decisions]);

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
      setFocusId(answerElementId(session.id));
      invitations.reload();
      upcoming.reload();
    } catch (error) {
      setRespondError(getParticipationErrorMessage(error));
    } finally {
      setRespondingId(null);
    }
  };

  const closeDecision = () => {
    setPendingDecision(null);
    setDecisionError(null);
  };

  const confirmDecision = async () => {
    if (!pendingDecision) return;
    setDecisionError(null);
    setIsDeciding(true);
    try {
      const { application, status } = pendingDecision;
      await campaignApi.decideApplication(application.id, status);
      setDecisions((current) => [...current, pendingDecision]);
      setAnnouncement(getDecisionMessage(pendingDecision));
      setFocusId(decisionElementId(application.id));
      closeDecision();
      applications.reload();
      // Places restantes et membres changent quand un joueur est accepté
      if (status === "ACCEPTED") campaigns.reload();
    } catch (error) {
      setDecisionError(getDecisionErrorMessage(error));
    } finally {
      setIsDeciding(false);
    }
  };

  const pendingApplications = applications.data?.filter(
    (application) => !decidedIds.includes(application.id),
  );
  const applicationGroups = groupByCampaign(
    pendingApplications ?? [],
    decisions,
  );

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
  const applicationCount = pendingApplications?.length ?? 0;
  const todoCount = invitationCount + applicationCount;
  const todoLoading =
    (invitations.isLoading && !invitations.data) ||
    (applications.isLoading && !applications.data);
  const todoError = !!invitations.error || !!applications.error;
  // Le bloc reste affiché tant qu'une confirmation de réponse y figure
  const hasTodoBlock =
    todoCount > 0 || todoError || answers.length > 0 || decisions.length > 0;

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

      {/* Rien en attente : la prochaine séance mène la page */}
      {nextSession && !hasTodoBlock && <NextSession session={nextSession} />}

      {todoLoading ? (
        <p className="text-body text-muted">Chargement…</p>
      ) : !hasTodoBlock ? null : (
        <TodoSection count={todoCount}>
          <ApplicationDecisionModal
            decision={
              pendingDecision && {
                pseudo: pendingDecision.application.applicant.pseudo,
                status: pendingDecision.status,
              }
            }
            error={decisionError}
            isSubmitting={isDeciding}
            onClose={closeDecision}
            onConfirm={confirmDecision}
          />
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
                          ariaLabel={`Décliner l'invitation à « ${session.title} »`}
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
                          ariaLabel={`Accepter l'invitation à « ${session.title} »`}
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
            (showApplications && applicationGroups.length > 0)) && (
            <TodoGroup
              title="Candidatures reçues"
              count={applicationCount}
              error={applications.error}
              onRetry={applications.reload}
            >
              {applicationGroups.map((group) => (
                <ApplicationGroup
                  key={group.campaign.id}
                  group={group}
                  disabled={isDeciding}
                  onDecide={(application, status) => {
                    setDecisionError(null);
                    setPendingDecision({ application, status });
                  }}
                />
              ))}
            </TodoGroup>
          )}
        </TodoSection>
      )}

      {/* Des décisions attendent : elles passent devant, la séance tient en une ligne */}
      {nextSession && hasTodoBlock && (
        <NextSession session={nextSession} compact />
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
                pickSentApplications(sentApplications.data, showAllSent)
              }
              total={sentApplications.data?.length}
              empty=""
              footer={
                (sentApplications.data?.length ?? 0) > SENT_PREVIEW && (
                  <button
                    type="button"
                    onClick={() => setShowAllSent((shown) => !shown)}
                    aria-expanded={showAllSent}
                    className="self-start rounded-sm text-body text-gold underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-gold max-sm:min-h-11"
                  >
                    {showAllSent
                      ? "Afficher moins"
                      : `Afficher ${otherCount(sentApplications.data?.length ?? 0)}`}
                  </button>
                )
              }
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
                    ...pendingBadge(
                      pendingApplications?.filter(
                        (application) =>
                          application.campaign.id === campaign.id,
                      ).length ?? 0,
                    ),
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
  // Affiché sous la liste (ex. « Afficher les autres »)
  footer?: React.ReactNode;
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
  footer,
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
      {!!items?.length && footer}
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
function NextSession({
  session,
  compact = false,
}: {
  session: SessionSummary;
  // Version une ligne, quand le bloc « À traiter » passe devant
  compact?: boolean;
}) {
  const headingId = useId();
  const titleId = useId();
  const start = new Date(session.startsAt);
  const plaque = {
    weekday: start.toLocaleDateString("fr-FR", { weekday: "short" }),
    day: start.getDate(),
    month: start.toLocaleDateString("fr-FR", { month: "short" }),
  };

  if (compact) {
    return (
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="sr-only">
          Prochaine séance
        </h2>
        <Link
          href={`/sessions/${session.id}`}
          className="group flex items-center gap-4 rounded-sm border border-border-strong bg-surface-raised px-[18px] py-3 outline-none transition-colors hover:border-gold focus-visible:ring-2 focus-visible:ring-gold"
        >
          <CalendarDays className="size-5 shrink-0 text-gold" aria-hidden />
          <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-label tracking-wider text-muted uppercase">
              Prochaine séance
            </span>
            <span className="font-display text-body font-bold text-foreground">
              {formatDayLabel(start)} ·{" "}
              {formatTimeRange(session.startsAt, session.endsAt)}
            </span>
            <span className="min-w-0 font-display text-body font-bold text-gold wrap-anywhere">
              {session.title}
            </span>
            <span className="text-body text-muted">
              {session.location.name} · {session.location.city}
            </span>
          </span>
          <ChevronRight
            className="size-5 shrink-0 text-muted transition-colors group-hover:text-gold"
            aria-hidden
          />
        </Link>
      </section>
    );
  }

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

type Decision = {
  application: ReceivedApplication;
  status: ApplicationDecision;
};

type ApplicationGroupData = {
  campaign: ReceivedApplication["campaign"];
  pending: ReceivedApplication[];
  decided: Decision[];
};

const decisionElementId = (applicationId: string) =>
  `decision-${applicationId}`;

const getDecisionMessage = ({ application, status }: Decision): string =>
  status === "ACCEPTED"
    ? `${application.applicant.pseudo} rejoint « ${application.campaign.name} ».`
    : `Candidature de ${application.applicant.pseudo} refusée.`;

// Nombre de candidatures en attente, en badge sur la carte de campagne du MJ
const pendingBadge = (count: number): string[] =>
  count > 0 ? [`${count} candidature${count > 1 ? "s" : ""}`] : [];

// Regroupe les candidatures par campagne, dans l'ordre de première apparition
function groupByCampaign(
  pending: ReceivedApplication[],
  decided: Decision[],
): ApplicationGroupData[] {
  const groups = new Map<string, ApplicationGroupData>();
  const groupFor = (campaign: ReceivedApplication["campaign"]) => {
    let group = groups.get(campaign.id);
    if (!group) {
      group = { campaign, pending: [], decided: [] };
      groups.set(campaign.id, group);
    }
    return group;
  };
  decided.forEach((decision) =>
    groupFor(decision.application.campaign).decided.push(decision),
  );
  pending.forEach((application) =>
    groupFor(application.campaign).pending.push(application),
  );
  return [...groups.values()];
}

// Candidatures reçues pour une campagne : décision possible sans quitter la page
function ApplicationGroup({
  group,
  disabled,
  onDecide,
}: {
  group: ApplicationGroupData;
  disabled: boolean;
  onDecide: (
    application: ReceivedApplication,
    status: ApplicationDecision,
  ) => void;
}) {
  const titleId = useId();
  const count = group.pending.length;

  return (
    <li className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h4
          id={titleId}
          className="font-display text-body font-bold wrap-anywhere text-foreground"
        >
          {group.campaign.name}
          {count > 0 && (
            <span className="font-body font-normal text-muted">
              {" "}
              · {count} en attente
            </span>
          )}
        </h4>
        <Link
          href={`/campaign-opened/${group.campaign.id}`}
          aria-describedby={titleId}
          className="flex items-center gap-1 rounded-sm text-label text-gold underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-gold"
        >
          Voir la campagne
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>

      <ul className="flex flex-col divide-y divide-border rounded-sm border border-border bg-surface">
        {group.decided.map((decision) => (
          <li
            key={decision.application.id}
            id={decisionElementId(decision.application.id)}
            tabIndex={-1}
            className="flex items-center gap-2 px-[18px] py-3 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-inset"
          >
            <Check
              className={`size-4 shrink-0 ${decision.status === "ACCEPTED" ? "text-success" : "text-muted"}`}
              aria-hidden
            />
            {getDecisionMessage(decision)}
          </li>
        ))}
        {group.pending.map((application) => {
          const pseudo = application.applicant.pseudo;
          return (
            <li key={application.id} className="flex flex-col gap-3 p-[18px]">
              <div className="flex items-center gap-3">
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold font-display text-label font-bold text-gold"
                  aria-hidden
                >
                  {pseudo.charAt(0).toUpperCase()}
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="font-display text-lead font-bold wrap-anywhere text-foreground">
                    {pseudo}
                  </span>
                  <span className="text-label text-muted">
                    Le{" "}
                    {new Date(application.createdAt).toLocaleDateString(
                      "fr-FR",
                    )}
                  </span>
                </div>
              </div>
              {application.message ? (
                <p className="line-clamp-2 text-body whitespace-pre-line text-foreground/85">
                  {application.message}
                </p>
              ) : (
                <p className="text-body text-muted">Pas de message.</p>
              )}
              <div className="flex flex-wrap justify-end gap-3">
                <Button
                  content="Refuser"
                  ariaLabel={`Refuser la candidature de ${pseudo}`}
                  variant="dark"
                  type="button"
                  disabled={disabled}
                  onClick={() => onDecide(application, "REJECTED")}
                />
                <Button
                  content="Accepter"
                  ariaLabel={`Accepter la candidature de ${pseudo}`}
                  variant="gold"
                  type="button"
                  disabled={disabled}
                  onClick={() => onDecide(application, "ACCEPTED")}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </li>
  );
}

// « l'autre candidature » / « les 3 autres candidatures »
const otherCount = (total: number): string => {
  const others = total - SENT_PREVIEW;
  return others === 1
    ? "l'autre candidature"
    : `les ${others} autres candidatures`;
};
