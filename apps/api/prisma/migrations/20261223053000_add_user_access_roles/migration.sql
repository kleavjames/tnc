-- CreateEnum
CREATE TYPE "AccessRole" AS ENUM ('superadmin', 'admin', 'coordinator', 'finance', 'manager');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "memberId" TEXT,
ADD COLUMN     "role" "AccessRole" NOT NULL DEFAULT 'coordinator';

-- CreateIndex
CREATE UNIQUE INDEX "users_memberId_key" ON "users"("memberId");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Existing logins become superadmins linked to their members.
UPDATE "users" SET "role" = 'superadmin' WHERE "username" IN ('kleavjames', 'admin');

UPDATE "users" u SET "memberId" = m."id"
FROM "members" m
WHERE u."username" = 'kleavjames'
  AND m."firstName" = 'Kleavant James' AND m."lastName" = 'Olmedo'
  AND NOT EXISTS (SELECT 1 FROM "users" x WHERE x."memberId" = m."id");

UPDATE "users" u SET "memberId" = m."id"
FROM "members" m
WHERE u."username" = 'admin'
  AND m."firstName" = 'Pamela Pearl' AND m."lastName" = 'Olmedo'
  AND NOT EXISTS (SELECT 1 FROM "users" x WHERE x."memberId" = m."id");
