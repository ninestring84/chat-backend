/*
  Warnings:

  - You are about to drop the `UserPhoto` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "UserPhoto" DROP CONSTRAINT "UserPhoto_userId_fkey";

-- DropTable
DROP TABLE "UserPhoto";

-- CreateTable
CREATE TABLE "UserPhotoAndDocument" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT NOT NULL,
    "url" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleteTime" TIMESTAMP(3),

    CONSTRAINT "UserPhotoAndDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "userPhoto_userId_idx" ON "UserPhotoAndDocument"("userId");

-- AddForeignKey
ALTER TABLE "UserPhotoAndDocument" ADD CONSTRAINT "UserPhotoAndDocument_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
