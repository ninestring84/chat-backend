/*
  Warnings:

  - You are about to alter the column `smoke` on the `MatchingCriteria` table. The data in that column could be lost. The data in that column will be cast from `Integer` to `SmallInt`.

*/
-- AlterTable
ALTER TABLE "MatchingCriteria" ALTER COLUMN "smoke" SET DATA TYPE SMALLINT;
