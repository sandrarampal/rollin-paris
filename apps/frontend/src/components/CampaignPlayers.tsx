import type { Campaign } from "@/api";

type TCampaignPlayers = {
  campaign: Campaign;
};

// Joueurs acceptés (les places restantes sont dans CampaignDetailInfos)
export default function CampaignPlayers({ campaign }: TCampaignPlayers) {
  const players = campaign.memberships ?? [];

  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-lead font-bold text-foreground">
        Joueurs
      </h2>

      {players.length === 0 ? (
        <p className="text-body text-muted">
          Aucun joueur n&apos;a encore rejoint la campagne.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {players.map(({ user }) => (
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
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
