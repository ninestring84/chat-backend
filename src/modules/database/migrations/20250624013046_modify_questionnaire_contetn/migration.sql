/*
  Warnings:

  - The `language` column on the `QuestionnaireContent` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "QuestionnaireContent" DROP COLUMN "language",
ADD COLUMN     "language" SMALLINT;
