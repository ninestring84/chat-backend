-- CreateTable
CREATE TABLE "public"."MatchingHeart" (
    "id" SERIAL NOT NULL,
    "freeHeart" SMALLINT NOT NULL,
    "paidHeart" SMALLINT NOT NULL,
    "userId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatchingHeart_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MatchingHeart_userId_key" ON "public"."MatchingHeart"("userId");

-- CreateIndex
CREATE INDEX "matchingHeart_userId_idx" ON "public"."MatchingHeart"("userId");

-- AddForeignKey
ALTER TABLE "public"."MatchingHeart" ADD CONSTRAINT "MatchingHeart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
