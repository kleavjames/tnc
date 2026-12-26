-- CreateEnum
CREATE TYPE "DgroupFrequency" AS ENUM ('weekly', 'twice_monthly', 'thrice_monthly');

-- AlterTable: every existing meeting becomes weekly
ALTER TABLE "dgroup_meetings" ADD COLUMN     "frequency" "DgroupFrequency" NOT NULL DEFAULT 'weekly';
