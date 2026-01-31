-- CreateTable
CREATE TABLE "UserNotificationSetting" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "chatMessage" BOOLEAN NOT NULL DEFAULT true,
    "newChatRoom" BOOLEAN NOT NULL DEFAULT true,
    "newLike" BOOLEAN NOT NULL DEFAULT true,
    "partnerVerification" BOOLEAN NOT NULL DEFAULT true,
    "referralReward" BOOLEAN NOT NULL DEFAULT true,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserNotificationSetting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserNotificationSetting_userId_key" ON "UserNotificationSetting"("userId");

-- CreateIndex
CREATE INDEX "userNotificationSetting_userId_idx" ON "UserNotificationSetting"("userId");

-- AddForeignKey
ALTER TABLE "UserNotificationSetting" ADD CONSTRAINT "UserNotificationSetting_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
