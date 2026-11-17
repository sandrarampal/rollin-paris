import { notFound } from "next/navigation";
import { isUuid } from "@/utils/uuid";
import SessionDetail from "./SessionDetail";

export default async function SessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Un identifiant mal formé ne peut correspondre à aucune séance
  if (!isUuid(id)) notFound();

  return <SessionDetail id={id} />;
}
