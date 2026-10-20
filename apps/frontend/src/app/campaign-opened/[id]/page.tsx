import { notFound } from "next/navigation";
import CampaignOpenedDetail from "./CampaignOpenedDetail";

// Même format que celui attendu par le ParseUUIDPipe du back
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CampaignOpenedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Un identifiant mal formé ne peut correspondre à aucune campagne : inutile
  // d'appeler l'API, et un 400 du back reste réservé aux vraies erreurs.
  if (!UUID_REGEX.test(id)) notFound();

  return <CampaignOpenedDetail id={id} />;
}
