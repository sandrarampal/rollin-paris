/*
  Warnings:

  - You are about to drop the column `order` on the `campaign_questions` table. All the data in the column will be lost.
  - You are about to drop the `campaign_application_answers` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `authorId` to the `campaign_questions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `campaign_questions` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "campaign_application_answers" DROP CONSTRAINT "campaign_application_answers_applicationId_fkey";

-- DropForeignKey
ALTER TABLE "campaign_application_answers" DROP CONSTRAINT "campaign_application_answers_questionId_fkey";

-- DropForeignKey
ALTER TABLE "campaign_questions" DROP CONSTRAINT "campaign_questions_campaignId_fkey";

-- AlterTable
ALTER TABLE "campaign_questions" DROP COLUMN "order",
ADD COLUMN     "answer" TEXT,
ADD COLUMN     "answeredAt" TIMESTAMP(3),
ADD COLUMN     "authorId" TEXT NOT NULL,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- DropTable
DROP TABLE "campaign_application_answers";

-- CreateIndex
CREATE INDEX "campaign_questions_campaignId_idx" ON "campaign_questions"("campaignId");

-- AddForeignKey
ALTER TABLE "campaign_questions" ADD CONSTRAINT "campaign_questions_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_questions" ADD CONSTRAINT "campaign_questions_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
