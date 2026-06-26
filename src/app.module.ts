import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ApplicationModule } from './application/application.module';
import { AuthModule } from './auth/auth.module';
import { DeadlineModule } from './deadline/deadline.module';
import { InternshipModule } from './internship/internship.module';
import { MailModule } from './mail/mail.module';
import { NotificationModule } from './notification/notification.module';
import { OfferModule } from './offer/offer.module';
import { CommentModule } from './report/comment/comment.module';
import { ReportModule } from './report/report.module';
import { UserModule } from './user/user.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    UserModule,
    OfferModule,
    InternshipModule,
    ApplicationModule,
    AuthModule,
    ReportModule,
    CommentModule,
    NotificationModule,
    MailModule,
    DeadlineModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
