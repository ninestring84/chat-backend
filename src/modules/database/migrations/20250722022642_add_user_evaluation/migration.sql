-- CreateTable
CREATE TABLE "UserEvaluation" (
    "id" SERIAL NOT NULL,
    "evaluatorId" INTEGER NOT NULL,
    "evaluateeId" INTEGER NOT NULL,
    "roomId" INTEGER NOT NULL,
    "accumulatedMannerTemperature" REAL NOT NULL,
    "keywordId" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "isPositive" BOOLEAN NOT NULL,
    "createTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleteTime" TIMESTAMP(3),

    CONSTRAINT "UserEvaluation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "userEvaluation_roomId_idx" ON "UserEvaluation"("roomId");

-- CreateIndex
CREATE INDEX "userEvaluation_evaluatorId_idx" ON "UserEvaluation"("evaluatorId");

-- CreateIndex
CREATE INDEX "userEvaluation_evaluateeId_idx" ON "UserEvaluation"("evaluateeId");

-- AddForeignKey
ALTER TABLE "UserEvaluation" ADD CONSTRAINT "UserEvaluation_evaluatorId_fkey" FOREIGN KEY ("evaluatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserEvaluation" ADD CONSTRAINT "UserEvaluation_evaluateeId_fkey" FOREIGN KEY ("evaluateeId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserEvaluation" ADD CONSTRAINT "UserEvaluation_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "ChatRoom"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
