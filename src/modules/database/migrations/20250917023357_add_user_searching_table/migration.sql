-- CreateTable
CREATE TABLE "public"."FemaleUserSearching" (
    "id" INTEGER NOT NULL,
    "smoke" BOOLEAN NOT NULL,
    "religion" SMALLINT NOT NULL,
    "birthDate" DATE NOT NULL,
    "maritalStatus" SMALLINT NOT NULL,
    "matchingDistance" INTEGER NOT NULL DEFAULT 100000,
    "coordinate" geometry(Point, 4326) NOT NULL,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FemaleUserSearching_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MaleUserSearching" (
    "id" INTEGER NOT NULL,
    "smoke" BOOLEAN NOT NULL,
    "religion" SMALLINT NOT NULL,
    "birthDate" DATE NOT NULL,
    "maritalStatus" SMALLINT NOT NULL,
    "matchingDistance" INTEGER NOT NULL DEFAULT 100000,
    "coordinate" geometry(Point, 4326) NOT NULL,
    "updateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MaleUserSearching_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "femaleUserSearching_coordinate_idx" ON "public"."FemaleUserSearching" USING GIST ("coordinate");

-- CreateIndex
CREATE INDEX "maleUserSearching_coordinate_idx" ON "public"."MaleUserSearching" USING GIST ("coordinate");
