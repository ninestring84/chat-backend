-- CreateTable
CREATE TABLE "public"."Searching" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "partnerId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Searching_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "searching_userId_idx" ON "public"."Searching"("userId");

-- CreateIndex
CREATE INDEX "searching_partnerId_idx" ON "public"."Searching"("partnerId");

-- AddForeignKey
ALTER TABLE "public"."Searching" ADD CONSTRAINT "Searching_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Searching" ADD CONSTRAINT "Searching_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
