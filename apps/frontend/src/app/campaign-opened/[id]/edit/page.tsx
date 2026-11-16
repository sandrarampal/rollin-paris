import { notFound } from "next/navigation";
import { isUuid } from "@/utils/uuid";
import EditCampaign from "./EditCampaign";

export default async function EditCampaignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isUuid(id)) notFound();

  return <EditCampaign id={id} />;
}
