import { Module } from '@nestjs/common';
import { MailModule } from '../../mail/mail.module';
import { NotificationModule } from '../../notification/notification.module';
import { PrismaService } from '../../prisma.service';
import { CommentController } from './comment.controller';
import { CommentService } from './comment.service';

@Module({
  imports: [NotificationModule, MailModule],
  providers: [CommentService, PrismaService],
  controllers: [CommentController],
})
export class CommentModule {}
