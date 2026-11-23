"use client";

import { CalendarDays, Clock, Crown, MapPin, Users } from "lucide-react";
import { useState } from "react";
import {
  ApiError,
  sessionApi,
  type ParticipationResponse,
  type SessionDetail as TSession,
} from "@/api";
import BackLink from "@/components/BackLink";
import Button from "@/components/Button";
import Card from "@/components/Card";
import SessionBadges from "@/components/SessionBadges";
import SessionInvite from "@/components/SessionInvite";
import { getParticipationErrorMessage } from "@/errors/participationError";
import useApiResource from "@/hook/useApiResource";
import useAuth from "@/hook/useAuth";
import {
  formatDayLabel,
  formatSessionSeats,
  formatTimeRange,
} from "@/utils/sessionLabels";

const STATUS_LABELS: Record<
  TSession["participants"][number]["status"],
  string
> = {
  CONFIRMED: "Confirmé",
  PENDING: "En attente",
  DECLINED: "A décliné",
  CANCELLED: "Annulé",
  REMOVED: "Retiré",
};

function getErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    // 401 : AuthProvider expire la session et AuthGuard redirige vers /login
    if (error.status === 401) return "Votre session a expiré.";
    if (error.status === 404) return "Cette séance n'existe pas.";
  }
  return `Impossible de charger la séance : ${error.message}`;
}

export default function SessionDetail({ id }: { id: string }) {
  const { data, isLoading, error, reload } = useApiResource(
    id,
    sessionApi.getSession,
  );
  const session = isLoading || error ? null : data;
  const { user } = useAuth();
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const respond = async (status: ParticipationResponse) => {
    setActionError(null);
    setIsSubmitting(true);
    try {
      await sessionApi.respondToSession(id, status);
      reload();
    } catch (respondError) {
      setActionError(getParticipationErrorMessage(respondError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <BackLink href="/sessions" label="Sessions" />

      {isLoading ? (
        <p className="text-body text-muted">Chargement de la séance…</p>
      ) : error ? (
        <p role="alert" className="text-body text-error">
          {getErrorMessage(error)}
        </p>
      ) : (
        session && (
          <article className="flex flex-col gap-6">
            <SessionHeader session={session} />
            <SessionInfos session={session} />
            <SessionPlayers session={session} />

            {user && user.id === session.gameMaster?.id ? (
              session.status !== "CANCELLED" &&
              session.status !== "COMPLETED" && (
                <SessionInvite session={session} onInvited={reload} />
              )
            ) : (
              <SessionRegistration
                session={session}
                isSubmitting={isSubmitting}
                error={actionError}
                onRespond={respond}
              />
            )}
          </article>
        )
      )}
    </main>
  );
}

function SessionHeader({ session }: { session: TSession }) {
  return (
    <header className="flex flex-col gap-2">
      <SessionBadges session={session} />
      <h1 className="font-display text-h1 font-bold text-foreground">
        {session.title}
      </h1>
      <p className="text-label text-muted">
        {session.campaign ? `Campagne : ${session.campaign.name}` : "One-shot"}
      </p>
      <p className="flex items-center gap-1.5 text-label text-muted">
        <Crown className="size-3.5 shrink-0" aria-hidden />
        MJ : {session.gameMaster?.pseudo ?? "compte supprimé"}
      </p>
      {session.theme && (
        <p className="text-body text-foreground/80">{session.theme}</p>
      )}
    </header>
  );
}

function SessionInfos({ session }: { session: TSession }) {
  const { location } = session;
  const details = [
    {
      icon: CalendarDays,
      label: "Date",
      value: formatDayLabel(new Date(session.startsAt)),
    },
    {
      icon: Clock,
      label: "Horaires",
      value: formatTimeRange(session.startsAt, session.endsAt),
    },
    {
      icon: MapPin,
      label: "Lieu",
      value: [
        location.name,
        `${location.address}, ${[location.postalCode, location.city].filter(Boolean).join(" ")}`,
        session.locationNote,
      ]
        .filter(Boolean)
        .join(" · "),
    },
    { icon: Users, label: "Joueurs", value: formatSessionSeats(session.seats) },
  ];

  return (
    <Card padding="lg">
      <dl className="flex flex-col gap-3">
        {details.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-2">
            <Icon className="size-4 shrink-0 text-gold" aria-hidden />
            <dt className="sr-only">{label}</dt>
            <dd className="text-body text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function SessionPlayers({ session }: { session: TSession }) {
  const players = session.participants.filter((p) => p.role === "PLAYER");

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-lead font-bold text-foreground">
        Joueurs
      </h2>
      {players.length === 0 ? (
        <p className="text-body text-muted">
          Aucun joueur n&apos;est encore inscrit.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {players.map(({ user, status }) => (
            <li
              key={user.id}
              className="flex items-center gap-2 rounded-sm border border-border-strong py-1 pr-3 pl-1"
            >
              <span
                className="flex size-6 shrink-0 items-center justify-center rounded-full border border-gold font-display text-caption font-bold text-gold"
                aria-hidden
              >
                {user.pseudo.charAt(0).toUpperCase()}
              </span>
              <span className="text-body text-foreground">{user.pseudo}</span>
              <span className="text-label text-muted">
                {STATUS_LABELS[status]}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type TSessionRegistration = {
  session: TSession;
  isSubmitting: boolean;
  error: string | null;
  onRespond: (status: ParticipationResponse) => void;
};

// Inscription d'un joueur ; le back reste seul juge (campagne, places, retrait)
function SessionRegistration({
  session,
  isSubmitting,
  error,
  onRespond,
}: TSessionRegistration) {
  const status = session.myParticipation?.status;
  const isOpen =
    session.status === "PUBLISHED" && new Date(session.startsAt) > new Date();
  if (!isOpen || status === "REMOVED") return null;

  const isFull = session.seats.remaining === 0;

  return (
    <section className="flex flex-col gap-3">
      {session.campaign && !session.myParticipation && (
        <p className="text-body text-muted">
          Séance réservée aux joueurs de la campagne et aux invités du MJ.
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {status === "CONFIRMED" ? (
          <Button
            content="Me désinscrire"
            variant="dark"
            type="button"
            onClick={() => onRespond("DECLINED")}
            disabled={isSubmitting}
          />
        ) : (
          <>
            <Button
              content={isFull ? "Séance complète" : "M'inscrire"}
              variant="gold"
              type="button"
              onClick={() => onRespond("CONFIRMED")}
              disabled={isSubmitting || isFull}
            />
            {status === "PENDING" && (
              <Button
                content="Décliner"
                variant="dark"
                type="button"
                onClick={() => onRespond("DECLINED")}
                disabled={isSubmitting}
              />
            )}
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="text-label text-error">
          {error}
        </p>
      )}
    </section>
  );
}
