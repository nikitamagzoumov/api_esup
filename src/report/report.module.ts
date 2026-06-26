import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { MailModule } from '../mail/mail.module';
import { NotificationModule } from '../notification/notification.module';
import { PrismaService } from '../prisma.service';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';

@Module({
  imports: [
    MulterModule.register({ dest: './uploads/reports' }),
    NotificationModule,
    MailModule,
  ],
  providers: [ReportService, PrismaService],
  controllers: [ReportController],
})
export class ReportModule {}
