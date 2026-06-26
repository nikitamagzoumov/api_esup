/*
  Warnings:

  - You are about to drop the column `endDate` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `startDate` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `validateByUserId` on the `Offer` table. All the data in the column will be lost.
  - You are about to drop the column `supervisorId` on the `Student` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "Offer" DROP CONSTRAINT "Offer_filledByUserId_fkey";

-- DropForeignKey
ALTER TABLE "Student" DROP CONSTRAINT "Student_supervisorId_fkey";

-- AlterTable
ALTER TABLE "Internship" ADD COLUMN     "supervisorId" TEXT;

-- AlterTable
ALTER TABLE "Offer" DROP COLUMN "endDate",
DROP COLUMN "startDate",
DROP COLUMN "validateByUserId",
ALTER COLUMN "address" DROP NOT NULL,
ALTER COLUMN "country" DROP NOT NULL,
ALTER COLUMN "filledByUserId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Student" DROP COLUMN "supervisorId";

-- AddForeignKey
ALTER TABLE "Offer" ADD CONSTRAINT "Offer_filledByUserId_fkey" FOREIGN KEY ("filledByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Internship" ADD CONSTRAINT "Internship_supervisorId_fkey" FOREIGN KEY ("supervisorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
