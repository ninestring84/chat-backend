-- CreateTable
CREATE TABLE "public"."Log" (
    "id" SERIAL NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Log_pkey" PRIMARY KEY ("id", "createdAt")
) PARTITION BY RANGE ("createdAt");

-- 2025년 8월 데이터를 위한 파티션을 생성합니다.
CREATE TABLE "Log_2025_08" PARTITION OF "Log"
FOR VALUES FROM ('2025-08-01') TO ('2025-09-01');

-- 2025년 9월 데이터를 위한 파티션을 생성합니다.
CREATE TABLE "Log_2025_09" PARTITION OF "Log"
FOR VALUES FROM ('2025-09-01') TO ('2025-10-01');
