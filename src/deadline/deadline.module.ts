import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module';
import { NotificationModule } from '../notification/notification.module';
import { PrismaService } from '../prisma.service';
import { DeadlineService } from './deadline.service';

@Module({
  imports: [NotificationModule, MailModule],
  providers: [DeadlineService, PrismaService],
})
export class DeadlineModule {}
