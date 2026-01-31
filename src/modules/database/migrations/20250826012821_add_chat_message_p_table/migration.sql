-- CreateTable
CREATE TABLE "public"."ChatMessageP" (
    "roomId" INTEGER NOT NULL,
    "sequence" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "type" SMALLINT NOT NULL DEFAULT 1,
    "content" TEXT NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleteTime" TIMESTAMP(3),

    CONSTRAINT "ChatMessageP_pkey" PRIMARY KEY ("roomId","sequence")
) PARTITION BY RANGE ("roomId");

-- 1~10000
CREATE TABLE "ChatMessageP_1_10000" PARTITION OF "ChatMessageP"
FOR VALUES FROM (1) TO (10000);

-- 10001~20000
CREATE TABLE "ChatMessageP_10001_20000" PARTITION OF "ChatMessageP"
FOR VALUES FROM (10001) TO (20000);

