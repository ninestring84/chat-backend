-- AlterTable
ALTER TABLE "public"."User" ADD COLUMN     "coordinate" geometry(Point, 4326),
ADD COLUMN     "matchingDistance" INTEGER;
