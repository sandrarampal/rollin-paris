-- DropForeignKey
ALTER TABLE "game_system_tags" DROP CONSTRAINT "game_system_tags_gameSystemId_fkey";

-- AddForeignKey
ALTER TABLE "game_system_tags" ADD CONSTRAINT "game_system_tags_gameSystemId_fkey" FOREIGN KEY ("gameSystemId") REFERENCES "game_systems"("id") ON DELETE CASCADE ON UPDATE CASCADE;
