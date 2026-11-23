-- DropForeignKey
ALTER TABLE "campaigns" DROP CONSTRAINT "campaigns_gameMasterId_fkey";

-- DropForeignKey
ALTER TABLE "sessions" DROP CONSTRAINT "sessions_gameMasterId_fkey";

-- AlterTable
ALTER TABLE "campaigns" ALTER COLUMN "gameMasterId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "sessions" ALTER COLUMN "gameMasterId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "tokensValidAfter" TIMESTAMP(3);

-- AddForeignKey
ALTER TABLE "campaigns" ADD CONSTRAINT "campaigns_gameMasterId_fkey" FOREIGN KEY ("gameMasterId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_gameMasterId_fkey" FOREIGN KEY ("gameMasterId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
