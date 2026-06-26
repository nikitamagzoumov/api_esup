import {
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import * as fs from 'fs';
import { PrismaClientKnownRequestError } from '../generated/prisma/internal/prismaNamespace';
import { ReportStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma.service';
import { ReportService } from './report.service';
import { NotificationService } from '../notification/notification.service';
import { MailService } from '../mail/mail.service';

jest.mock('fs', () => ({
  unlink: jest.fn(),
  createReadStream: jest.fn(),
}));

type ReportRecord = {
  id: string;
  fileUrl: string | null;
  deliveryDate: Date | null;
  deadline: Date;
  status: (typeof ReportStatus)[keyof typeof ReportStatus];
  studentId: string;
  validatorId: string | null;
};

type PrismaMock = {
  student: {
    findUnique: jest.Mock;
  };
  report: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
  };
  user: {
    findUnique: jest.Mock;
  };
};

const createPrismaMock = (): PrismaMock => ({
  student: {
    findUnique: jest.fn(),
  },
  report: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
  },
});

const makeKnownRequestError = (code: string): PrismaClientKnownRequestError =>
  new PrismaClientKnownRequestError('Prisma known request error', {
    code,
    clientVersion: 'test',
  });

const makeReport = (overrides: Partial<ReportRecord> = {}): ReportRecord => ({
  id: 'report-1',
  fileUrl: null,
  deliveryDate: null,
  deadline: new Date('2026-06-01'),
  status: ReportStatus.UNFILLED,
  studentId: 'student-1',
  validatorId: null,
  ...overrides,
});

const makeReportWithAuthor = (overrides: Record<string, unknown> = {}) => ({
  ...makeReport(),
  author: {
    userId: 'student-user-1',
    internship: { supervisorId: 'tutor-1' },
    user: {
      firstName: 'Baptiste',
      lastName: 'Kieffer',
      email: 'baptiste.kieffer2@etu.unistra.fr',
    },
  },
  ...overrides,
});

describe('ReportService', () => {
  let service: ReportService;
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
    service = new ReportService(
      prisma as unknown as PrismaService,
      notificationService,
      mailService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  describe('findByStudent', () => {
    it('returns reports when student exists', async () => {
      const reports = [makeReport()];
      prisma.student.findUnique.mockResolvedValueOnce({ id: 'student-1' });
      prisma.report.findMany.mockResolvedValueOnce(reports);

      await expect(service.findByStudent('student-1')).resolves.toEqual(reports);
      expect(prisma.report.findMany).toHaveBeenCalledWith({
        where: { studentId: 'student-1' },
      });
    });

    it('throws NotFoundException when student does not exist', async () => {
      prisma.student.findUnique.mockResolvedValueOnce(null);

      await expect(service.findByStudent('missing-student')).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.report.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('returns report when user is internship manager', async () => {
      const report = makeReportWithAuthor();
      prisma.report.findUnique.mockResolvedValueOnce(report);

      await expect(service.findOne('report-1', { id: 'manager-1', role: 'INTERNSHIP_MANAGER' })).resolves.toEqual(report);
    });

    it('throws NotFoundException when report does not exist', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(null);

      await expect(service.findOne('missing-report', { id: 'user-1', role: 'STUDENT' })).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('throws ForbiddenException when user has no access', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor());

      await expect(service.findOne('report-1', { id: 'other-user', role: 'STUDENT' })).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });
  });

  describe('create', () => {
    it('creates report with UNFILLED status and next Sunday deadline', async () => {
      const fixedDate = new Date('2026-01-10T00:00:00.000Z');
      jest.useFakeTimers();
      jest.setSystemTime(fixedDate);

      const expectedDeadline = new Date(fixedDate);
      expectedDeadline.setDate(fixedDate.getDate() + 1);
      expectedDeadline.setHours(23, 59, 59, 0);

      const created = makeReport({ deadline: expectedDeadline });
      prisma.report.create.mockResolvedValueOnce(created);

      await expect(service.create('student-1')).resolves.toEqual(created);
      expect(prisma.report.create).toHaveBeenCalledWith({
        data: {
          status: 'UNFILLED',
          deadline: expectedDeadline,
          author: {
            connect: {
              id: 'student-1',
            },
          },
        },
      });
    });

    it('throws NotFoundException when prisma returns P2025', async () => {
      prisma.report.create.mockRejectedValueOnce(makeKnownRequestError('P2025'));

      await expect(service.create('missing-student')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws InternalServerErrorException for unknown errors', async () => {
      prisma.report.create.mockRejectedValueOnce(new Error('Unknown'));

      await expect(service.create('student-1')).rejects.toBeInstanceOf(InternalServerErrorException);
    });
  });

  describe('findFile', () => {
    it('throws NotFoundException when report does not exist', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(null);

      await expect(
        service.findFile('missing-report', { id: 'student-user-1', role: 'STUDENT' }, { set: jest.fn() } as never),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws NotFoundException when report has no file', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor({ fileUrl: null }));

      await expect(
        service.findFile('report-1', { id: 'student-user-1', role: 'STUDENT' }, { set: jest.fn() } as never),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws ForbiddenException when user has no access to file', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(
        makeReportWithAuthor({ fileUrl: '/uploads/reports/report.pdf' }),
      );

      await expect(
        service.findFile('report-1', { id: 'another-user', role: 'STUDENT' }, { set: jest.fn() } as never),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('streams file when user is authorized', async () => {
      const on = jest.fn();
      const pipe = jest.fn();
      (fs.createReadStream as jest.Mock).mockReturnValueOnce({ on, pipe });
      const res = { set: jest.fn() };
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor({ fileUrl: '/uploads/reports/report.pdf' }));

      await expect(
        service.findFile('report-1', { id: 'student-user-1', role: 'STUDENT' }, res as never),
      ).resolves.toBeUndefined();
      expect(fs.createReadStream).toHaveBeenCalledTimes(1);
      expect(res.set).toHaveBeenCalledTimes(1);
      expect(on).toHaveBeenCalledWith('error', expect.any(Function));
      expect(pipe).toHaveBeenCalledWith(res);
    });
  });

  describe('saveFile', () => {
    const file = { filename: 'new-report.pdf' } as Express.Multer.File;

    it('throws NotFoundException when file is missing', async () => {
      await expect(service.saveFile('student-user-1', 'report-1', undefined as never)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('throws NotFoundException when report does not exist', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(null);

      await expect(service.saveFile('student-user-1', 'missing-report', file)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws ForbiddenException when user is not author', async () => {
      prisma.report.findUnique.mockResolvedValueOnce({
        ...makeReport(),
        author: { userId: 'another-user' },
      });

      await expect(service.saveFile('student-user-1', 'report-1', file)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('updates report file and status when upload is valid', async () => {
      const fixedDate = new Date('2026-01-10T00:00:00.000Z');
      jest.useFakeTimers();
      jest.setSystemTime(fixedDate);

      prisma.report.findUnique.mockResolvedValueOnce({
        ...makeReport({ fileUrl: '/uploads/reports/old-report.pdf' }),
        author: {
          userId: 'student-user-1',
          user: {
            firstName: 'Baptiste',
            lastName: 'Kieffer',
            email: 'baptiste.kieffer2@etu.unistra.fr',
          },
        },
      });
      prisma.report.update.mockResolvedValueOnce(makeReport({ status: ReportStatus.WAITING }));

      await expect(service.saveFile('student-user-1', 'report-1', file)).resolves.toEqual(
        makeReport({ status: ReportStatus.WAITING }),
      );

      expect(fs.unlink).toHaveBeenCalledTimes(1);
      expect(prisma.report.update).toHaveBeenCalledWith({
        where: { id: 'report-1' },
        data: {
          fileUrl: '/uploads/reports/new-report.pdf',
          status: 'WAITING',
          deliveryDate: fixedDate,
        },
      });
    });
  });

  describe('validate', () => {
    it('throws NotFoundException when report does not exist', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(null);

      await expect(
        service.validate('missing-report', { status: ReportStatus.VALIDATED }, 'manager-1', 'INTERNSHIP_MANAGER'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws ForbiddenException when report is UNFILLED', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor({ status: ReportStatus.UNFILLED }));

      await expect(
        service.validate('report-1', { status: ReportStatus.VALIDATED }, 'manager-1', 'INTERNSHIP_MANAGER'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws ForbiddenException when validator is unauthorized', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor({ status: ReportStatus.WAITING }));

      await expect(
        service.validate('report-1', { status: ReportStatus.VALIDATED }, 'other-user', 'TUTOR_TEACHER'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('creates a new report when validation status is REFUSED', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor({ status: ReportStatus.WAITING }));
      prisma.report.update.mockResolvedValueOnce(makeReport({ status: ReportStatus.REFUSED }));
      const createSpy = jest.spyOn(service, 'create').mockResolvedValueOnce(makeReport({ id: 'report-new' }));

      await expect(
        service.validate('report-1', { status: ReportStatus.REFUSED }, 'tutor-1', 'TUTOR_TEACHER'),
      ).resolves.toEqual(makeReport({ status: ReportStatus.REFUSED }));
      expect(createSpy).toHaveBeenCalledWith('student-1', new Date('2026-06-01'));
    });

    it('updates report status to VALIDATED and creates a new report', async () => {
      prisma.report.findUnique.mockResolvedValueOnce(makeReportWithAuthor({ status: ReportStatus.WAITING }));
      prisma.report.update.mockResolvedValueOnce(makeReport({ status: ReportStatus.VALIDATED }));
      const createSpy = jest.spyOn(service, 'create').mockResolvedValueOnce(makeReport({ id: 'report-new' }));

      await expect(
        service.validate('report-1', { status: ReportStatus.VALIDATED }, 'manager-1', 'INTERNSHIP_MANAGER'),
      ).resolves.toEqual(makeReport({ status: ReportStatus.VALIDATED }));

      const expectedDeadline = new Date('2026-06-01');
      expectedDeadline.setDate(expectedDeadline.getDate() + 6);
      expectedDeadline.setHours(23, 59, 59, 0);

      expect(createSpy).toHaveBeenCalledWith('student-1', expectedDeadline);
      expect(prisma.report.update).toHaveBeenCalledWith({
        where: { id: 'report-1' },
        data: {
          status: ReportStatus.VALIDATED,
          validatedBy: {
            connect: {
              id: 'manager-1',
            },
          },
        },
      });
    });
  });
});
