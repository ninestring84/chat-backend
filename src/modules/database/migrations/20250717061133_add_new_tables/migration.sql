-- AlterTable
ALTER TABLE "FemaleUserLocation" ADD COLUMN     "matchingDistance" INTEGER NOT NULL DEFAULT 100000;

-- AlterTable
ALTER TABLE "MaleUserLocation" ADD COLUMN     "matchingDistance" INTEGER NOT NULL DEFAULT 100000;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "areaLevel1" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "locality" TEXT;

-- CreateTable
CREATE TABLE "UserAcquaintance" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "acquaintanceId" INTEGER,
    "name" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserAcquaintance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserDevice" (
    "id" SERIAL NOT NULL,
    "deviceId" TEXT NOT NULL,
    "fcmToken" TEXT,
    "platform" SMALLINT NOT NULL,
    "osVersion" TEXT NOT NULL,
    "appVersion" TEXT NOT NULL,
    "deviceModel" TEXT NOT NULL,
    "firstInstallTime" TIMESTAMP(3) NOT NULL,
    "installReferrer" TEXT NOT NULL,
    "carrier" TEXT NOT NULL,
    "timezone" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserDevice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserReport" (
    "id" SERIAL NOT NULL,
    "reporterId" INTEGER NOT NULL,
    "reportedId" INTEGER NOT NULL,
    "roomId" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleteTime" TIMESTAMP(3),

    CONSTRAINT "UserReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserAcquaintance_userId_key" ON "UserAcquaintance"("userId");

-- CreateIndex
CREATE INDEX "userAcquaintance_userId_idx" ON "UserAcquaintance"("userId");

-- CreateIndex
CREATE INDEX "userAcquaintance_acquaintanceId_idx" ON "UserAcquaintance"("acquaintanceId");

-- CreateIndex
CREATE INDEX "userAcquaintance_phoneNumber_idx" ON "UserAcquaintance"("phoneNumber");

-- CreateIndex
CREATE UNIQUE INDEX "UserDevice_userId_key" ON "UserDevice"("userId");

-- CreateIndex
CREATE INDEX "userDevice_userId_idx" ON "UserDevice"("userId");

-- CreateIndex
CREATE INDEX "userReport_roomId_idx" ON "UserReport"("roomId");

-- CreateIndex
CREATE INDEX "userReport_reporterId_idx" ON "UserReport"("reporterId");

-- CreateIndex
CREATE INDEX "userReport_reportedId_idx" ON "UserReport"("reportedId");

-- AddForeignKey
ALTER TABLE "UserAcquaintance" ADD CONSTRAINT "UserAcquaintance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserAcquaintance" ADD CONSTRAINT "UserAcquaintance_acquaintanceId_fkey" FOREIGN KEY ("acquaintanceId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserDevice" ADD CONSTRAINT "UserDevice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserReport" ADD CONSTRAINT "UserReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserReport" ADD CONSTRAINT "UserReport_reportedId_fkey" FOREIGN KEY ("reportedId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserReport" ADD CONSTRAINT "UserReport_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "ChatRoom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
