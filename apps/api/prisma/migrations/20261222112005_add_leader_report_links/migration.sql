-- CreateEnum
CREATE TYPE "LeaderRosterRequestType" AS ENUM ('add', 'remove', 'invite');

-- CreateEnum
CREATE TYPE "LeaderRosterRequestStatus" AS ENUM ('pending', 'approved', 'denied');

-- CreateTable
CREATE TABLE "leader_report_links" (
    "id" TEXT NOT NULL,
    "leaderId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "leader_report_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leader_roster_requests" (
    "id" TEXT NOT NULL,
    "leaderId" TEXT NOT NULL,
    "meetingId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "type" "LeaderRosterRequestType" NOT NULL,
    "status" "LeaderRosterRequestStatus" NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leader_roster_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "leader_report_links_leaderId_key" ON "leader_report_links"("leaderId");

-- CreateIndex
CREATE UNIQUE INDEX "leader_report_links_tokenHash_key" ON "leader_report_links"("tokenHash");

-- CreateIndex
CREATE INDEX "leader_roster_requests_leaderId_idx" ON "leader_roster_requests"("leaderId");

-- CreateIndex
CREATE INDEX "leader_roster_requests_meetingId_idx" ON "leader_roster_requests"("meetingId");

-- CreateIndex
CREATE INDEX "leader_roster_requests_memberId_idx" ON "leader_roster_requests"("memberId");

-- CreateIndex
CREATE INDEX "leader_roster_requests_status_idx" ON "leader_roster_requests"("status");

-- AddForeignKey
ALTER TABLE "leader_report_links" ADD CONSTRAINT "leader_report_links_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leader_roster_requests" ADD CONSTRAINT "leader_roster_requests_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leader_roster_requests" ADD CONSTRAINT "leader_roster_requests_meetingId_fkey" FOREIGN KEY ("meetingId") REFERENCES "dgroup_meetings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leader_roster_requests" ADD CONSTRAINT "leader_roster_requests_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
