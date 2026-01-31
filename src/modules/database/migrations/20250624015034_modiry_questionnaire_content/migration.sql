/*
  Warnings:

  - Made the column `language` on table `QuestionnaireContent` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "QuestionnaireContent" ALTER COLUMN "language" SET NOT NULL;
