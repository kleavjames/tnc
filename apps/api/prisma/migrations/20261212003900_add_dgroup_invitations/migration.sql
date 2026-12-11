-- CreateEnum
CREATE TYPE "DgroupInvitationStatus" AS ENUM ('pending', 'accepted', 'rejected');

-- CreateTable
CREATE TABLE "dgroup_invitations" (
    "id" TEXT NOT NULL,
    "meetingId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "status" "DgroupInvitationStatus" NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dgroup_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dgroup_invitations_meetingId_idx" ON "dgroup_invitations"("meetingId");

-- CreateIndex
CREATE INDEX "dgroup_invitations_memberId_idx" ON "dgroup_invitations"("memberId");

-- One pending invitation per member. Accepted and rejected rows stay as history.
CREATE UNIQUE INDEX "dgroup_invitations_one_pending_per_member" ON "dgroup_invitations"("memberId") WHERE "status" = 'pending';

-- AddForeignKey
ALTER TABLE "dgroup_invitations" ADD CONSTRAINT "dgroup_invitations_meetingId_fkey" FOREIGN KEY ("meetingId") REFERENCES "dgroup_meetings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dgroup_invitations" ADD CONSTRAINT "dgroup_invitations_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
