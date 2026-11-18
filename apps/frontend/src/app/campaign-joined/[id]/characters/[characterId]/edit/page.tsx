import { notFound } from "next/navigation";
import { isUuid } from "@/utils/uuid";
import EditCharacter from "./EditCharacter";

export default async function EditCharacterPage({
  params,
}: {
  params: Promise<{ id: string; characterId: string }>;
}) {
  const { id, characterId } = await params;

  if (!isUuid(id) || !isUuid(characterId)) notFound();

  return <EditCharacter campaignId={id} characterId={characterId} />;
}
