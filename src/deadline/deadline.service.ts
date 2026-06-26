import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { MailService } from '../mail/mail.service';
import { NotificationService } from '../notification/notification.service';
import { PrismaService } from '../prisma.service';

@Injectable()
export class DeadlineService {
  private readonly logger = new Logger(DeadlineService.name);

  constructor(
    private prisma: PrismaService,
    private notificationService: NotificationService,
    private mailService: MailService,
  ) {}

  @Cron('0 8 * * *')
  async checkDeadlines(): Promise<void> {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const start = new Date(tomorrow);
    start.setHours(0, 0, 0, 0);
    const end = new Date(tomorrow);
    end.setHours(23, 59, 59, 999);

    const reports = await this.prisma.report.findMany({
      where: {
        status: 'UNFILLED',
        deadline: { gte: start, lte: end },
      },
      include: {
        author: {
          include: { user: true },
        },
      },
    });

    this.logger.log(`Deadline check: ${reports.length} rapport(s) à rappeler`);

    for (const report of reports) {
      const userId = report.author.userId;
      const email = report.author.user.email;
      const firstName = report.author.user.firstName;

      await this.notificationService.createForUsers([userId], {
        type: 'DEADLINE_REMINDER',
        title: 'Deadline dans 1 jour',
        message: 'Votre rapport est dû demain. Pensez à le déposer avant la deadline.',
        link: `/student/docs/${report.id}`,
      });

      await this.mailService.sendNotification(
        email,
        '[Esup Stages] Deadline rapport dans 1 jour',
        `Bonjour ${firstName},\n\nVotre rapport est dû demain. Pensez à le déposer avant la deadline.\n\nCordialement,\nEsup Stages`,
      );
    }
  }
}
