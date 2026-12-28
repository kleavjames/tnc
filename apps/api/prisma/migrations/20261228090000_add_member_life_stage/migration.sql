-- CreateEnum
CREATE TYPE "LifeStage" AS ENUM ('kids', 'youth', 'young_adult', 'young_married', 'married', 'seniors');

-- AlterTable: nullable until every existing member is filled in
ALTER TABLE "members" ADD COLUMN     "lifeStage" "LifeStage";

-- Same rules as src/members/life-stage.ts
UPDATE "members"
SET "lifeStage" = (
  CASE
    WHEN aged."age" < 12 THEN 'kids'
    WHEN aged."age" >= 60 THEN 'seniors'
    WHEN aged."age" >= 41 THEN 'married'
    WHEN "members"."civilStatus" <> 'single' THEN 'young_married'
    WHEN aged."age" <= 21 THEN 'youth'
    ELSE 'young_adult'
  END
)::"LifeStage"
FROM (
  SELECT
    "id",
    date_part('year', age((now() AT TIME ZONE 'Asia/Manila')::date, "birthdate")) AS "age"
  FROM "members"
) AS aged
WHERE aged."id" = "members"."id";

ALTER TABLE "members" ALTER COLUMN "lifeStage" SET NOT NULL;
