import CampaignOpenedDetail from "./CampaignOpenedDetail";

export default async function CampaignOpenedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CampaignOpenedDetail id={id} />;
}
