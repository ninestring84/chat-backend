/*
  Warnings:

  - You are about to drop the `UserAcquaintance` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "UserAcquaintance" DROP CONSTRAINT "UserAcquaintance_acquaintanceId_fkey";

-- DropForeignKey
ALTER TABLE "UserAcquaintance" DROP CONSTRAINT "UserAcquaintance_userId_fkey";

-- DropIndex
DROP INDEX "maleUserLocation_phoneNumber_idx";

-- DropTable
DROP TABLE "UserAcquaintance";

-- CreateTable
CREATE TABLE "ContactBlockList" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "contactId" TEXT,
    "name" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContactBlockList_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "userAcquaintance_userId_idx" ON "ContactBlockList"("userId");

-- CreateIndex
CREATE INDEX "userAcquaintance_phoneNumber_idx" ON "ContactBlockList"("phoneNumber");

-- AddForeignKey
ALTER TABLE "ContactBlockList" ADD CONSTRAINT "ContactBlockList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
