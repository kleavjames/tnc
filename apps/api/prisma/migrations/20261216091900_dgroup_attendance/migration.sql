-- CreateTable
CREATE TABLE "dgroup_attendances" (
    "id" TEXT NOT NULL,
    "meetingId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "date" DATE NOT NULL,

    CONSTRAINT "dgroup_attendances_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dgroup_attendances_memberId_idx" ON "dgroup_attendances"("memberId");

-- CreateIndex
CREATE UNIQUE INDEX "dgroup_attendances_meetingId_memberId_date_key" ON "dgroup_attendances"("meetingId", "memberId", "date");

-- AddForeignKey
ALTER TABLE "dgroup_attendances" ADD CONSTRAINT "dgroup_attendances_meetingId_fkey" FOREIGN KEY ("meetingId") REFERENCES "dgroup_meetings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dgroup_attendances" ADD CONSTRAINT "dgroup_attendances_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
