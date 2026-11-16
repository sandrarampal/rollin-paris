import { notFound } from "next/navigation";
import { isUuid } from "@/utils/uuid";
import CampaignOpenedDetail from "./CampaignOpenedDetail";

export default async function CampaignOpenedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Un identifiant mal formé ne peut correspondre à aucune campagne : inutile
  // d'appeler l'API, et un 400 du back reste réservé aux vraies erreurs.
  if (!isUuid(id)) notFound();

  return <CampaignOpenedDetail id={id} />;
}
