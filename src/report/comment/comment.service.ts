import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { MailService } from 'src/mail/mail.service';
import { NotificationService } from 'src/notification/notification.service';
import { PrismaService } from 'src/prisma.service';
import { CreateCommentDto } from './dto/create-comment.dto';

@Injectable()
export class CommentService {
  constructor(
    private prisma: PrismaService,
    private notificationService: NotificationService,
    private mailService: MailService,
  ) {}

  async findAllByReport(reportId: string, user: { id: string, role: string }) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      include: {
        author: {
          include: { internship: true }
        }
      }
    });

    if (!report) {
      throw new NotFoundException('Rapport non trouvé');
    }

    if (
      user.role !== 'INTERNSHIP_MANAGER'
      && report.author.userId !== user.id
      && report.author.internship?.supervisorId !== user.id
    ) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à accéder à ce rapport');
    }

    return this.prisma.comment.findMany({
      where: { reportId },
      include: { author: true }
    });
  }

  async create(reportId: string, createCommentDto: CreateCommentDto, userId: string, userRole: string) {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      include: {
        author: {
          include: {
            user: true,
            internship: true,
          }
        }
      }
    });

    if (!report) {
      throw new NotFoundException('Rapport non trouvé');
    }

    if (userRole !== 'INTERNSHIP_MANAGER' && userId !== report.author.internship?.supervisorId && userId !== report.author.userId) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à commenter ce rapport');
    }

    const comment = await this.prisma.comment.create({
      data: {
        text: createCommentDto.text,
        report: { connect: { id: reportId } },
        author: { connect: { id: userId } },
      },
      include: { author: true },
    });

    const authorName = `${comment.author.firstName} ${comment.author.lastName}`;

    if (userRole === 'STUDENT') {
      if (report.author.internship?.supervisorId) {
        const supervisor = await this.prisma.user.findUnique({
          where: { id: report.author.internship.supervisorId },
          select: { id: true, email: true },
        });
        if (supervisor) {
          await this.notificationService.createForUsers([supervisor.id], {
            type: 'COMMENT_ADDED',
            title: 'Nouveau commentaire',
            message: `${authorName} a commenté un rapport.`,
            link: `/professor/students`,
          });
          await this.mailService.sendNotification(
            supervisor.email,
            '[Esup Stages] Nouveau commentaire sur un rapport',
            `Bonjour,\n\n${authorName} a ajouté un commentaire sur un rapport.\n\nCordialement,\nEsup Stages`,
          );
        }
      }
    } else {
      const studentUserId = report.author.userId;
      const studentEmail = report.author.user.email;
      const studentName = `${report.author.user.firstName} ${report.author.user.lastName}`;

      await this.notificationService.createForUsers([studentUserId], {
        type: 'COMMENT_ADDED',
        title: 'Nouveau commentaire',
        message: `${authorName} a commenté votre rapport.`,
        link: `/student/docs/${reportId}`,
      });

      await this.mailService.sendNotification(
        studentEmail,
        '[Esup Stages] Nouveau commentaire sur votre rapport',
        `Bonjour ${studentName},\n\n${authorName} a ajouté un commentaire sur votre rapport.\n\nCordialement,\nEsup Stages`,
      );
    }

    return comment;
  }
}
