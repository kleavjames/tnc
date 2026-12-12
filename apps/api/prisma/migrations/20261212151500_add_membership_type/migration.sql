-- CreateEnum
CREATE TYPE "MembershipType" AS ENUM ('member', 'dgroup');

-- AlterTable
ALTER TABLE "members" ADD COLUMN "membershipType" "MembershipType" NOT NULL DEFAULT 'member';
