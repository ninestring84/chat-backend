/*
  Warnings:

  - You are about to drop the column `content` on the `Questionnaire` table. All the data in the column will be lost.
  - You are about to drop the column `userId` on the `Questionnaire` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Questionnaire" DROP COLUMN "content",
DROP COLUMN "userId";

-- CreateTable
CREATE TABLE "QuestionnaireContent" (
    "id" SERIAL NOT NULL,
    "questionnaireId" INTEGER NOT NULL,
    "language" TEXT NOT NULL,
    "content" TEXT NOT NULL,

    CONSTRAINT "QuestionnaireContent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "questionnaireContent_questionnaireId_idx" ON "QuestionnaireContent"("questionnaireId");

-- AddForeignKey
ALTER TABLE "QuestionnaireContent" ADD CONSTRAINT "QuestionnaireContent_questionnaireId_fkey" FOREIGN KEY ("questionnaireId") REFERENCES "Questionnaire"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
