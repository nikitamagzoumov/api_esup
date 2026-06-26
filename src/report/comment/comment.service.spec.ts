import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { CommentService } from './comment.service';
import { NotificationService } from '../../notification/notification.service';
import { MailService } from '../../mail/mail.service';

type CommentRecord = {
  id: string;
  text: string;
  reportId: string;
  userId: string;
  author: {
    firstName: string;
    lastName: string;
  };
};

type PrismaMock = {
  report: {
    findUnique: jest.Mock;
  };
  comment: {
    findMany: jest.Mock;
    create: jest.Mock;
  };
};

const createPrismaMock = (): PrismaMock => ({
  report: {
    findUnique: jest.fn(),
  },
  comment: {
    findMany: jest.fn(),
    create: jest.fn(),
  },
});

const makeComment = (overrides: Partial<CommentRecord> = {}): CommentRecord => ({
  id: 'comment-1',
  text: 'Bon travail',
  reportId: 'report-1',
  userId: 'tutor-1',
  author: {
    firstName: 'Romain',
    lastName: 'Orhand',
  },
  ...overrides,
});

const makeReportWithAuthor = () => ({
  id: 'report-1',
  author: {
    userId: 'student-user-1',
    internship: { supervisorId: 'tutor-1' },
    user: {
      firstName: 'Baptiste',
      lastName: 'Kieffer',
      email: 'baptiste.kieffer2@etu.unistra.fr',
    },
  },
});

describe('CommentService', () => {
  let service: CommentService;
  let prisma: PrismaMock;
  let notificationService: NotificationService;
  let mailService: MailService;

  beforeEach(() => {
    prisma = createPrismaMock();
    notificationService = {
      createForUsers: jest.fn(),
    } as unknown as NotificationService;
    mailService = {
      sendNotification: jest.fn(),
    } as unknown as MailService;
    service = new CommentService(
      prisma as unknown as PrismaService,
      notificationService,
      mailService,
    );
  });

  describe('findAllByReport', () => {
    it('returns comments when user is authorized', async () => {
      const comments = [makeComment()];
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor());
      prisma.comment.findMany.mockResolvedValueOnce(comments);

      await expect(service.findAllByReport('report-1', { id: 'tutor-1', role: 'TUTOR_TEACHER' })).resolves.toEqual(
        comments,
      );
      expect(prisma.comment.findMany).toHaveBeenCalledWith({
        where: { reportId: 'report-1' },
        include: { author: true },
      });
    });

    it('throws NotFoundException when report does not exist', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(null);

      await expect(service.findAllByReport('missing-report', { id: 'user-1', role: 'STUDENT' })).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('throws ForbiddenException when user has no access', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor());

      await expect(service.findAllByReport('report-1', { id: 'other-user', role: 'STUDENT' })).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(prisma.comment.findMany).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('creates comment when user is authorized', async () => {
      const created = makeComment();
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor());
      prisma.comment.create.mockResolvedValueOnce(created);

      await expect(
        service.create('report-1', { text: 'Bon travail' }, 'tutor-1', 'TUTOR_TEACHER'),
      ).resolves.toEqual(created);
      expect(prisma.comment.create).toHaveBeenCalledWith({
        data: {
          text: 'Bon travail',
          report: {
            connect: { id: 'report-1' },
          },
          author: {
            connect: { id: 'tutor-1' },
          },
        },
        include: { author: true },
      });
    });

    it('throws NotFoundException when report does not exist', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(null);

      await expect(service.create('missing-report', { text: 'x' }, 'user-1', 'STUDENT')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.comment.create).not.toHaveBeenCalled();
    });

    it('throws ForbiddenException when user has no permission', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor());

      await expect(service.create('report-1', { text: 'x' }, 'other-user', 'STUDENT')).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(prisma.comment.create).not.toHaveBeenCalled();
    });
  });
});
