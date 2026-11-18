import { notFound } from "next/navigation";
import { isUuid } from "@/utils/uuid";
import NewCharacter from "./NewCharacter";

export default async function NewCharacterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isUuid(id)) notFound();

  return <NewCharacter campaignId={id} />;
}
