import { Clock, Crown, MapPin, Users } from "lucide-react";
import Link from "next/link";
import type { SessionSummary } from "@/api";
import Card from "@/components/Card";
import SessionBadges from "@/components/SessionBadges";
import { formatSessionSeats, formatTimeRange } from "@/utils/sessionLabels";

type TSessionCard = {
  session: SessionSummary;
};

export default function SessionCard({ session }: TSessionCard) {
  const details = [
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

  return (
    <Link
      href={`/sessions/${session.id}`}
      className="group block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-gold"
    >
      <Card
        padding="lg"
        className="flex flex-col gap-4 transition-colors group-hover:border-gold sm:flex-row sm:items-center sm:gap-6"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <SessionBadges session={session} />

          <h3 className="font-display text-lead font-bold text-foreground">
            {session.title}
          </h3>

          <p className="text-label text-muted">
            {session.campaign
              ? `Campagne : ${session.campaign.name}`
              : "One-shot"}
          </p>

          <p className="flex items-center gap-1.5 text-label text-muted">
            <Crown className="size-3.5 shrink-0" aria-hidden />
            MJ : {session.gameMaster?.pseudo ?? "compte supprimé"}
          </p>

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
      </Card>
    </Link>
  );
}
