import BackLink from "@/components/BackLink";
import SessionForm from "@/components/SessionForm";
import { isUuid } from "@/utils/uuid";

export default async function NewSessionPage({
  searchParams,
}: {
  searchParams: Promise<{ campaignId?: string | string[] }>;
}) {
  const { campaignId } = await searchParams;
  // Un identifiant mal formé est ignoré : le formulaire part en one-shot
  const initialCampaignId =
    typeof campaignId === "string" && isUuid(campaignId)
      ? campaignId
      : undefined;

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      {initialCampaignId ? (
        <BackLink
          href={`/campaign-opened/${initialCampaignId}`}
          label="Retour à la campagne"
        />
      ) : (
        <BackLink href="/sessions" label="Prochaines sessions" />
      )}

      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h1 font-bold text-gold">
          Nouvelle séance
        </h1>
        <p className="text-lead text-muted">
          Planifiez une séance de campagne ou un one-shot.
        </p>
      </header>

      <SessionForm campaignId={initialCampaignId} />
    </main>
  );
}
