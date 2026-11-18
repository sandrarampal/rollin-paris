import { notFound } from "next/navigation";
import { isUuid } from "@/utils/uuid";
import CampaignJoinedDetail from "./CampaignJoinedDetail";

export default async function CampaignJoinedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Un identifiant mal formé ne peut correspondre à aucune campagne
  if (!isUuid(id)) notFound();

  return <CampaignJoinedDetail id={id} />;
}
