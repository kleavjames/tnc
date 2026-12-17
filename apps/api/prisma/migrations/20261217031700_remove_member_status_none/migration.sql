-- Existing dgroup-only people are already accepted. membershipType stays as it is.
UPDATE "members"
SET "status" = 'approved'
WHERE "status" = 'none';

CREATE TYPE "MemberStatus_new" AS ENUM ('pending', 'approved', 'reject');

ALTER TABLE "members" ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "members"
  ALTER COLUMN "status" TYPE "MemberStatus_new"
  USING ("status"::text::"MemberStatus_new");

ALTER TYPE "MemberStatus" RENAME TO "MemberStatus_old";
ALTER TYPE "MemberStatus_new" RENAME TO "MemberStatus";

DROP TYPE "MemberStatus_old";

ALTER TABLE "members"
  ALTER COLUMN "status" SET DEFAULT 'pending'::"MemberStatus";
