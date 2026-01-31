/*
  Warnings:

  - The `message` column on the `Log` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "public"."Log" ADD COLUMN     "tags" TEXT[],
DROP COLUMN "message",
ADD COLUMN     "message" JSONB;
