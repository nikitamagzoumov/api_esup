import { Module } from '@nestjs/common';
import { OfferService } from './offer.service';
import { OfferController } from './offer.controller';
import { PrismaService } from '../prisma.service';

@Module({
  providers: [OfferService, PrismaService],
  controllers: [OfferController],
})
export class OfferModule {}
