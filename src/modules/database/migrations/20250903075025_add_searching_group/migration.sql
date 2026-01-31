/*
  Warnings:

  - You are about to drop the column `userId` on the `Searching` table. All the data in the column will be lost.
  - Added the required column `groupId` to the `Searching` table without a default value. This is not possible if the table is not empty.
  - Added the required column `status` to the `Searching` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."Searching" DROP CONSTRAINT "Searching_userId_fkey";

-- DropIndex
DROP INDEX "public"."searching_userId_idx";

-- AlterTable
ALTER TABLE "public"."Searching" DROP COLUMN "userId",
ADD COLUMN     "groupId" INTEGER NOT NULL,
ADD COLUMN     "status" SMALLINT NOT NULL;

-- CreateTable
CREATE TABLE "public"."SearchingGroup" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT NOT NULL,
    "userId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleteTime" TIMESTAMP(3),

    CONSTRAINT "SearchingGroup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "searchingGroup_userId_idx" ON "public"."SearchingGroup"("userId");

-- CreateIndex
CREATE INDEX "searchingGroup_createTime_idx" ON "public"."SearchingGroup"("createTime" DESC);

-- CreateIndex
CREATE INDEX "searching_groupId_idx" ON "public"."Searching"("groupId");

-- AddForeignKey
ALTER TABLE "public"."Searching" ADD CONSTRAINT "Searching_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "public"."SearchingGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SearchingGroup" ADD CONSTRAINT "SearchingGroup_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
