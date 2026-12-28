-- CreateTable
CREATE TABLE "media" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "contentType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "media_key_key" ON "media"("key");

-- AlterTable
ALTER TABLE "content" ADD COLUMN     "prayerFastingMediaId" TEXT;

-- AddForeignKey
ALTER TABLE "content" ADD CONSTRAINT "content_prayerFastingMediaId_fkey" FOREIGN KEY ("prayerFastingMediaId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
