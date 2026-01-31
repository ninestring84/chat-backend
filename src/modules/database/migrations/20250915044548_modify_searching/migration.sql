/*
  Warnings:

  - Added the required column `profileCheckStatus` to the `Searching` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."Searching" ADD COLUMN     "profileCheckStatus" SMALLINT NOT NULL;
