import { Injectable, InternalServerErrorException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { Report, ReportStatus } from '../generated/prisma/client';
import { PrismaClientKnownRequestError } from '../generated/prisma/internal/prismaNamespace';
import * as fs from 'fs';
import * as path from 'path';
import { Response } from 'express';
import { ReportValidationDto } from './dto/report-validation.dto';
import { NotificationService } from '../notification/notification.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class ReportService {
  constructor(
    private prisma: PrismaService,
    private notificationService: NotificationService,
    private mailService: MailService,
  ) {}

  async findByStudent(studentId: string): Promise<Report[]> {
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
    });

    if (!student) {
      throw new NotFoundException('Etudiant non trouvé');
    }

    return this.prisma.report.findMany({
      where: {
        studentId: studentId
      }
    });
  }

  async findOne(reportId: string, user: { id: string, role: string }): Promise<Report | null> {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      include: {
        comments: {
          include: {
            author: {
              select: {
                firstName: true,
                lastName: true,
                role: true
              }
            }
          }
        },
        author: {
          include: {
            internship: true
          }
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

    return report;
  }

  private nextSunday(from: Date = new Date()): Date {
    const date = new Date(from);
    const daysUntilSunday = date.getDay() === 0 ? 7 : 7 - date.getDay();
    date.setDate(date.getDate() + daysUntilSunday);
    date.setHours(23, 59, 59, 0);
    return date;
  }

  async create(studentId: string, deadline?: Date): Promise<Report> {
    try {
      return await this.prisma.report.create({
        data: {
          status: 'UNFILLED',
          deadline: deadline ?? this.nextSunday(),
          author: {
            connect: {
              id: studentId,
            }
          }
        },
      });
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      if (error instanceof PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException('Etudiant non trouvé');
      }
      throw new InternalServerErrorException("Impossible de créér le rapport");
    }
  }

  async findFile(reportId: string, user: { id: string, role: string }, res: Response): Promise<void> {
    const report = await this.prisma.report.findUnique({
      where: { id: reportId },
      include: {
        author: {
          include: {
            internship: true
          }
        }
      }
    });

    if (!report) throw new NotFoundException('Rapport non trouvé');
    if (!report.fileUrl) throw new NotFoundException('Aucun fichier associé à ce rapport');

    if (
      user.role !== 'INTERNSHIP_MANAGER'
      && user.id !== report.author.userId
      && user.id !== report.author.internship?.supervisorId
    ) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à accéder à ce fichier');
    }

    const filePath = path.join('.', report.fileUrl);
    const stream = fs.createReadStream(filePath);

    stream.on('error', () => {
      throw new NotFoundException('Fichier introuvable sur le serveur');
    });

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${path.basename(filePath)}"`,
    });

    stream.pipe(res);
  }

  async saveFile(userId: string, reportId: string, file: Express.Multer.File): Promise<Report> {
    if (!file) {
      throw new NotFoundException('Fichier non trouvé');
    }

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

    if (userId !== report.author.userId) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à modifier ce rapport');
    }

    if (report.fileUrl) {
      const oldPath = path.join('.', report.fileUrl);
      fs.unlink(oldPath, (err) => {
        if (err) console.warn('Ancien fichier introuvable ou déjà supprimé :', err.message);
      });
    }

    const fileUrl = `/uploads/reports/${file.filename}`;

    const updated = await this.prisma.report.update({
      where: { id: reportId },
      data: { fileUrl, status: 'WAITING', deliveryDate: new Date() },
    });

    const studentName = `${report.author.user.firstName} ${report.author.user.lastName}`;

    if (report.author.internship?.supervisorId) {
      const supervisor = await this.prisma.user.findUnique({
        where: { id: report.author.internship.supervisorId },
        select: { id: true, email: true },
      });
      if (supervisor) {
        await this.notificationService.createForUsers([supervisor.id], {
          type: 'DOCUMENT_SUBMITTED',
          title: 'Nouveau rapport déposé',
          message: `${studentName} a déposé un rapport.`,
          link: `/professor/students`,
        });
        await this.mailService.sendNotification(
          supervisor.email,
          '[Esup Stages] Nouveau rapport déposé',
          `Bonjour,\n\n${studentName} a déposé un rapport sur la plateforme.\n\nCordialement,\nEsup Stages`,
        );
      }
    }

    return updated;
  }

  async validate(reportId: string, reportValidationDto: ReportValidationDto, userId: string, userRole: string): Promise<Report> {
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

    if (report.status == ReportStatus.UNFILLED) {
      throw new ForbiddenException('Ce rapport ne peut pas être validé ou refusé');
    }

    if (userRole !== 'INTERNSHIP_MANAGER' && userId !== report.author.internship?.supervisorId) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à valider ou refuser ce rapport');
    }

    if (reportValidationDto.status === ReportStatus.VALIDATED) {
      await this.create(report.studentId, this.nextSunday(report.deadline ?? new Date()));
    } else if (reportValidationDto.status === ReportStatus.REFUSED) {
      await this.create(report.studentId, report.deadline ?? this.nextSunday());
    }

    const updated = await this.prisma.report.update({
      where: { id: reportId },
      data: {
        status: reportValidationDto.status,
        validatedBy: { connect: { id: userId } },
      },
    });

    const studentUserId = report.author.userId;
    const studentEmail = report.author.user.email;
    const studentName = `${report.author.user.firstName} ${report.author.user.lastName}`;
    const isValidated = reportValidationDto.status === ReportStatus.VALIDATED;

    await this.notificationService.createForUsers([studentUserId], {
      type: isValidated ? 'REPORT_VALIDATED' : 'REPORT_REFUSED',
      title: isValidated ? 'Rapport validé' : 'Rapport refusé',
      message: isValidated
        ? 'Votre rapport a été validé.'
        : 'Votre rapport a été refusé. Un nouveau rapport a été créé.',
      link: `/student/docs/${reportId}`,
    });

    await this.mailService.sendNotification(
      studentEmail,
      isValidated ? '[Esup Stages] Rapport validé' : '[Esup Stages] Rapport refusé',
      isValidated
        ? `Bonjour ${studentName},\n\nVotre rapport a été validé.\n\nCordialement,\nEsup Stages`
        : `Bonjour ${studentName},\n\nVotre rapport a été refusé. Un nouveau rapport a été créé, veuillez le déposer dans les délais.\n\nCordialement,\nEsup Stages`,
    );

    return updated;
  }
}
