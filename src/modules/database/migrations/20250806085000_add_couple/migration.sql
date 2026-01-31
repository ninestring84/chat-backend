-- CreateTable
CREATE TABLE "public"."Couple" (
    "id" SERIAL NOT NULL,
    "status" SMALLINT NOT NULL,
    "chatRoomId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "partnerId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Couple_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Couple_chatRoomId_key" ON "public"."Couple"("chatRoomId");

-- CreateIndex
CREATE INDEX "couple_userId_idx" ON "public"."Couple"("userId");

-- CreateIndex
CREATE INDEX "couple_partnerId_idx" ON "public"."Couple"("partnerId");

-- CreateIndex
CREATE INDEX "couple_chatRoomId_idx" ON "public"."Couple"("chatRoomId");

-- AddForeignKey
ALTER TABLE "public"."Couple" ADD CONSTRAINT "Couple_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Couple" ADD CONSTRAINT "Couple_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Couple" ADD CONSTRAINT "Couple_chatRoomId_fkey" FOREIGN KEY ("chatRoomId") REFERENCES "public"."ChatRoom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
