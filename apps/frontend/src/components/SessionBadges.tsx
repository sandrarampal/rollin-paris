import type { SessionSummary } from "@/api";
import { getParticipationLabel } from "@/utils/sessionLabels";

// Seul PUBLISHED n'a pas de badge : c'est l'état attendu d'une séance
const STATUS_LABELS: Record<
  Exclude<SessionSummary["status"], "PUBLISHED">,
  string
> = {
  DRAFT: "Brouillon",
  CANCELLED: "Annulée",
  COMPLETED: "Terminée",
};

type TSessionBadges = {
  session: Pick<SessionSummary, "gameSystem" | "status" | "myParticipation">;
};

// Système de jeu, statut de la séance et participation de l'utilisateur
export default function SessionBadges({ session }: TSessionBadges) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="rounded-sm border border-border-strong px-2 py-0.5 font-display text-tag uppercase tracking-wider text-gold">
        {session.gameSystem.name}
      </span>
      {session.status !== "PUBLISHED" && (
        <span className="rounded-sm border border-border px-2 py-0.5 font-display text-tag uppercase tracking-wider text-muted">
          {STATUS_LABELS[session.status]}
        </span>
      )}
      {session.myParticipation && (
        <span className="rounded-sm bg-surface-raised px-2 py-0.5 font-display text-tag uppercase tracking-wider text-foreground">
          {getParticipationLabel(session.myParticipation)}
        </span>
      )}
    </div>
  );
}
