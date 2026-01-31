/*
  Warnings:

  - You are about to drop the column `deleteTime` on the `ChatRoom` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "ChatRoom" DROP COLUMN "deleteTime",
ADD COLUMN     "partnerDeleteTime" TIMESTAMP(3),
ADD COLUMN     "userDeleteTime" TIMESTAMP(3);
