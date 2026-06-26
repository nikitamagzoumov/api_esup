/*
  Warnings:

  - A unique constraint covering the columns `[offerId]` on the table `Internship` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Internship_offerId_key" ON "Internship"("offerId");
