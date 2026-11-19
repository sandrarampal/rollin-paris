import { notFound } from "next/navigation";
import { isUuid } from "@/utils/uuid";
import CampaignJoinedDetail from "./CampaignJoinedDetail";

// Filtres de la liste « Mes campagnes » repris par le lien retour
const LIST_PARAMS = ["role", "completed"];

export default async function CampaignJoinedPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { id } = await params;
  const query = await searchParams;

  // Un identifiant mal formé ne peut correspondre à aucune campagne
  if (!isUuid(id)) notFound();

  const back = new URLSearchParams();
  for (const name of LIST_PARAMS) {
    const value = query[name];
    if (typeof value === "string") back.set(name, value);
  }
  const backSearch = back.toString();

  return (
    <CampaignJoinedDetail
      id={id}
      backHref={`/campaign-joined${backSearch ? `?${backSearch}` : ""}`}
    />
  );
}
