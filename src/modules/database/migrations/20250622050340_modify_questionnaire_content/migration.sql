/*
  Warnings:

  - You are about to drop the column `content` on the `QuestionnaireOption` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "QuestionnaireContent" ADD COLUMN     "questionnaireOptionId" INTEGER;

-- AlterTable
ALTER TABLE "QuestionnaireOption" DROP COLUMN "content";

-- AddForeignKey
ALTER TABLE "QuestionnaireContent" ADD CONSTRAINT "QuestionnaireContent_questionnaireOptionId_fkey" FOREIGN KEY ("questionnaireOptionId") REFERENCES "QuestionnaireOption"("id") ON DELETE SET NULL ON UPDATE CASCADE;
