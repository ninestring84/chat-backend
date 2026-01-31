-- AlterTable
ALTER TABLE "public"."ContactBlockList" ADD COLUMN     "blockUserId" INTEGER;

-- CreateIndex
CREATE INDEX "user_phoneNumber_idx" ON "public"."User"("phoneNumber");

-- CreateIndex
CREATE INDEX "user_email_idx" ON "public"."User"("email");

-- RenameIndex
ALTER INDEX "public"."userAcquaintance_phoneNumber_idx" RENAME TO "contactBlockList_phoneNumber_idx";

-- RenameIndex
ALTER INDEX "public"."userAcquaintance_userId_idx" RENAME TO "contactBlockList_userId_idx";
