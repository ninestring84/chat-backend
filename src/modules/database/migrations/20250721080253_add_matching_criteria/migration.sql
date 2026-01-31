-- CreateTable
CREATE TABLE "MatchingCriteria" (
    "id" SERIAL NOT NULL,
    "minAge" SMALLINT NOT NULL,
    "maxAge" SMALLINT NOT NULL,
    "smoke" INTEGER,
    "religion" TEXT,
    "maritalStatus" TEXT,
    "userId" INTEGER NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatchingCriteria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MatchingCriteria_userId_key" ON "MatchingCriteria"("userId");

-- CreateIndex
CREATE INDEX "matchingCriteria_userId_idx" ON "MatchingCriteria"("userId");

-- AddForeignKey
ALTER TABLE "MatchingCriteria" ADD CONSTRAINT "MatchingCriteria_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
