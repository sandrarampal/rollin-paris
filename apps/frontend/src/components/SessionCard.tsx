import { CalendarDays, Clock, Crown, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import type { SessionSummary } from "@/api";
import Card from "@/components/Card";
import SessionBadges from "@/components/SessionBadges";
import {
  formatDayLabel,
  formatSessionSeats,
  formatTimeRange,
} from "@/utils/sessionLabels";

type TSessionCard = {
  session: SessionSummary;
  // À masquer quand la liste est déjà groupée par jour (page Sessions)
  showDate?: boolean;
  // h4 quand la carte est sous un sous-titre h3 (bloc « À traiter »)
  titleAs?: "h3" | "h4";
  // Boutons affichés en pied de carte (ex. répondre à une invitation)
  actions?: React.ReactNode;
};

export default function SessionCard({
  session,
  showDate = true,
  titleAs: Title = "h3",
  actions,
}: TSessionCard) {
  const titleId = useId();
  const details = [
    ...(showDate
      ? [
          {
            icon: CalendarDays,
            label: "Date",
            value: formatDayLabel(new Date(session.startsAt)),
          },
        ]
      : []),
    {
      icon: Clock,
      label: "Horaires",
      value: formatTimeRange(session.startsAt, session.endsAt),
    },
    {
      icon: MapPin,
      label: "Lieu",
      value: `${session.location.name} · ${session.location.city}`,
    },
    { icon: Users, label: "Joueurs", value: formatSessionSeats(session.seats) },
  ];

  const content = (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <SessionBadges session={session} />

        <Title
          id={titleId}
          className="font-display text-lead font-bold text-foreground transition-colors group-hover:text-gold"
        >
          {session.title}
        </Title>

        <p className="text-label text-muted">
          {session.campaign
            ? `Campagne : ${session.campaign.name}`
            : "One-shot"}
        </p>

        {/* Le badge « Vous êtes MJ » suffit quand c'est l'utilisateur */}
        {session.myParticipation?.role !== "GAME_MASTER" && (
          <p className="flex items-center gap-1.5 text-label text-muted">
            <Crown className="size-3.5 shrink-0" aria-hidden />
            MJ : {session.gameMaster?.pseudo ?? "compte supprimé"}
          </p>
        )}

        {session.theme && (
          <p className="line-clamp-2 text-body text-foreground/80">
            {session.theme}
          </p>
        )}
      </div>

      <dl className="flex flex-wrap gap-x-6 gap-y-3 border-t border-border pt-4 sm:shrink-0 sm:flex-col sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
        {details.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-2">
            <Icon className="size-4 shrink-0 text-gold" aria-hidden />
            <dt className="sr-only">{label}</dt>
            <dd className="text-body text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
  const href = `/sessions/${session.id}`;

  // Avec des actions, la carte n'est plus un lien entier (pas de bouton dans un
  // lien) : seule la zone d'infos est cliquable, les boutons sont en pied
  if (actions) {
    return (
      <Card
        padding="none"
        className="transition-colors has-[a:hover]:border-gold"
      >
        <Link
          href={href}
          aria-labelledby={titleId}
          className="group block p-[18px] outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-inset"
        >
          {content}
        </Link>
        <div className="flex flex-wrap justify-end gap-3 border-t border-border px-[18px] py-3">
          {actions}
        </div>
      </Card>
    );
  }

  return (
    <Link
      href={href}
      // Le nom du lien est le titre, pas l'enchaînement badges + détails
      aria-labelledby={titleId}
      className="group block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
    >
      <Card padding="lg" className="transition-colors group-hover:border-gold">
        {content}
      </Card>
    </Link>
  );
}
