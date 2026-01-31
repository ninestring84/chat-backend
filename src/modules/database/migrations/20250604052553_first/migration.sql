-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "postgis";

-- CreateTable
CREATE TABLE "ErrorLog" (
    "id" BIGSERIAL NOT NULL,
    "ip" TEXT,
    "appVersion" TEXT,
    "status" SMALLINT NOT NULL,
    "method" TEXT NOT NULL,
    "controller" TEXT,
    "handler" TEXT,
    "request" TEXT,
    "reason" TEXT,
    "userId" INTEGER,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ErrorLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotFoundErrorLog" (
    "id" BIGSERIAL NOT NULL,
    "ip" TEXT,
    "appVersion" TEXT,
    "status" SMALLINT NOT NULL,
    "method" TEXT NOT NULL,
    "controller" TEXT,
    "handler" TEXT,
    "request" TEXT,
    "reason" TEXT,
    "userId" INTEGER,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotFoundErrorLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FailLog" (
    "id" BIGSERIAL NOT NULL,
    "ip" TEXT,
    "appVersion" TEXT,
    "status" SMALLINT NOT NULL,
    "method" TEXT NOT NULL,
    "controller" TEXT,
    "handler" TEXT,
    "message" TEXT,
    "request" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "userId" INTEGER,
    "createTime" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FailLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SuccessLog" (
    "id" BIGSERIAL NOT NULL,
    "ip" TEXT,
    "appVersion" TEXT,
    "method" TEXT NOT NULL,
    "controller" TEXT NOT NULL,
    "handler" TEXT NOT NULL,
    "request" TEXT,
    "reply" TEXT,
    "elapsed" SMALLINT NOT NULL,
    "userId" INTEGER,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SuccessLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "authProvider" SMALLINT NOT NULL,
    "authId" TEXT,
    "idCard" TEXT,
    "name" TEXT,
    "gender" SMALLINT,
    "birthDate" DATE,
    "maritalStatus" SMALLINT,
    "smoke" BOOLEAN,
    "religion" SMALLINT,
    "height" REAL,
    "job" SMALLINT,
    "jobDuties" TEXT,
    "profilePhoto" TEXT,
    "email" TEXT NOT NULL,
    "nickname" TEXT,
    "phoneNumber" TEXT,
    "password" TEXT,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleteTime" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaleUserLocation" (
    "id" SERIAL NOT NULL,
    "coordinate" geometry(Point, 4326) NOT NULL,
    "userId" INTEGER NOT NULL,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MaleUserLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FemaleUserLocation" (
    "id" SERIAL NOT NULL,
    "coordinate" geometry(Point, 4326) NOT NULL,
    "userId" INTEGER NOT NULL,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FemaleUserLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserActivity" (
    "id" SERIAL NOT NULL,
    "isOnline" BOOLEAN NOT NULL,
    "userId" INTEGER NOT NULL,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPhoto" (
    "id" SERIAL NOT NULL,
    "url" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleteTime" TIMESTAMP(3),

    CONSTRAINT "UserPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserKeyword" (
    "id" SERIAL NOT NULL,
    "keyword" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserKeyword_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserStory" (
    "id" SERIAL NOT NULL,
    "type" SMALLINT NOT NULL,
    "content" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserStory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CocoaPoint" (
    "id" SERIAL NOT NULL,
    "point" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CocoaPoint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Matching" (
    "id" SERIAL NOT NULL,
    "status" SMALLINT NOT NULL,
    "userId" INTEGER NOT NULL,
    "partnerId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Matching_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatRoom" (
    "id" SERIAL NOT NULL,
    "status" SMALLINT NOT NULL,
    "roomKey" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "partnerId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleteTime" TIMESTAMP(3),

    CONSTRAINT "ChatRoom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatUserActivity" (
    "id" SERIAL NOT NULL,
    "roomId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "lastChatMessageId" INTEGER NOT NULL,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatUserActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChatMessage" (
    "id" SERIAL NOT NULL,
    "roomId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleteTime" TIMESTAMP(3),

    CONSTRAINT "ChatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "successLog_userId_idx" ON "SuccessLog"("userId");

-- CreateIndex
CREATE INDEX "successLog_createTime_idx" ON "SuccessLog"("createTime" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "MaleUserLocation_userId_key" ON "MaleUserLocation"("userId");

-- CreateIndex
CREATE INDEX "maleUserLocation_userId_idx" ON "MaleUserLocation"("userId");

-- CreateIndex
CREATE INDEX "maleUser_coordinate_idx" ON "MaleUserLocation" USING GIST ("coordinate");

-- CreateIndex
CREATE UNIQUE INDEX "FemaleUserLocation_userId_key" ON "FemaleUserLocation"("userId");

-- CreateIndex
CREATE INDEX "femaleUserLocation_userId_idx" ON "FemaleUserLocation"("userId");

-- CreateIndex
CREATE INDEX "femaleUser_coordinate_idx" ON "FemaleUserLocation" USING GIST ("coordinate");

-- CreateIndex
CREATE UNIQUE INDEX "UserActivity_userId_key" ON "UserActivity"("userId");

-- CreateIndex
CREATE INDEX "userActivity_userId_idx" ON "UserActivity"("userId");

-- CreateIndex
CREATE INDEX "userPhoto_userId_idx" ON "UserPhoto"("userId");

-- CreateIndex
CREATE INDEX "userKeyword_userId_idx" ON "UserKeyword"("userId");

-- CreateIndex
CREATE INDEX "userStory_userId_idx" ON "UserStory"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CocoaPoint_userId_key" ON "CocoaPoint"("userId");

-- CreateIndex
CREATE INDEX "cocoaPoint_userId_idx" ON "CocoaPoint"("userId");

-- CreateIndex
CREATE INDEX "matching_userId_idx" ON "Matching"("userId");

-- CreateIndex
CREATE INDEX "matching_partnerId_idx" ON "Matching"("partnerId");

-- CreateIndex
CREATE INDEX "chatRoom_userId_idx" ON "ChatRoom"("userId");

-- CreateIndex
CREATE INDEX "chatRoom_partnerId_idx" ON "ChatRoom"("partnerId");

-- CreateIndex
CREATE INDEX "chatUserActivity_userId_idx" ON "ChatUserActivity"("userId");

-- CreateIndex
CREATE INDEX "chatUserActivity_roomId_idx" ON "ChatUserActivity"("roomId");

-- CreateIndex
CREATE INDEX "chatMessage_userId_idx" ON "ChatMessage"("userId");

-- CreateIndex
CREATE INDEX "chatMessage_roomId_idx" ON "ChatMessage"("roomId");

-- AddForeignKey
ALTER TABLE "MaleUserLocation" ADD CONSTRAINT "MaleUserLocation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FemaleUserLocation" ADD CONSTRAINT "FemaleUserLocation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserActivity" ADD CONSTRAINT "UserActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPhoto" ADD CONSTRAINT "UserPhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserKeyword" ADD CONSTRAINT "UserKeyword_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserStory" ADD CONSTRAINT "UserStory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CocoaPoint" ADD CONSTRAINT "CocoaPoint_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Matching" ADD CONSTRAINT "Matching_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Matching" ADD CONSTRAINT "Matching_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatRoom" ADD CONSTRAINT "ChatRoom_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatRoom" ADD CONSTRAINT "ChatRoom_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatUserActivity" ADD CONSTRAINT "ChatUserActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatUserActivity" ADD CONSTRAINT "ChatUserActivity_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "ChatRoom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
