-- CreateTable
CREATE TABLE "public"."CocoaPointHistory" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "changeType" SMALLINT NOT NULL,
    "amount" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CocoaPointHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cocoaPointHistory_userId_idx" ON "public"."CocoaPointHistory"("userId");

-- AddForeignKey
ALTER TABLE "public"."CocoaPointHistory" ADD CONSTRAINT "CocoaPointHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
