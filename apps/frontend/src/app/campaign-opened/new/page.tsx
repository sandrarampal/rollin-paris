import BackLink from "@/components/BackLink";
import CampaignForm from "@/components/CampaignForm";
import { isUuid } from "@/utils/uuid";

export default async function NewCampaignPage({
  searchParams,
}: {
  searchParams: Promise<{ gameSystemId?: string | string[] }>;
}) {
  const { gameSystemId } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <BackLink href="/campaign-opened" label="Campagnes ouvertes" />

      <header className="flex flex-col gap-1">
        <h1 className="font-display text-h1 font-bold text-gold">
          Nouvelle campagne
        </h1>
        <p className="text-lead text-muted">
          Présentez votre table pour trouver vos joueurs.
        </p>
      </header>

      <CampaignForm
        defaultGameSystemId={
          typeof gameSystemId === "string" && isUuid(gameSystemId)
            ? gameSystemId
            : undefined
        }
      />
    </main>
  );
}
