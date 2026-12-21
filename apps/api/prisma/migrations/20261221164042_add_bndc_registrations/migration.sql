-- CreateTable
CREATE TABLE "bndc_registrations" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bndc_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bndc_registrations_memberId_key" ON "bndc_registrations"("memberId");

-- AddForeignKey
ALTER TABLE "bndc_registrations" ADD CONSTRAINT "bndc_registrations_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
