/*
  Warnings:

  - You are about to drop the column `status` on the `Questionnaire` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."Questionnaire" DROP COLUMN "status",
ADD COLUMN     "deleteTime" TIMESTAMP(3);
