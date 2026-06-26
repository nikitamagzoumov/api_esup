-- AlterEnum
ALTER TYPE "ReportStatus" ADD VALUE 'UNFILLED';

-- AlterTable
ALTER TABLE "Report" ADD COLUMN     "deadline" TIMESTAMP(3),
ALTER COLUMN "deliveryDate" DROP NOT NULL,
ALTER COLUMN "deliveryDate" DROP DEFAULT;
