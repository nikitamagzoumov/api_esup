import {
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaClientKnownRequestError } from '../generated/prisma/internal/prismaNamespace';
import { PrismaService } from '../prisma.service';
import { ApplicationService } from './application.service';

type ApplicationRecord = {
  id: string;
  date: Date;
  offerId: string;
  studentId: string;
};

type PrismaMock = {
  application: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    delete: jest.Mock;
  };
};

const createPrismaMock = (): PrismaMock => ({
  application: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
  },
});

const makeKnownRequestError = (code: string): PrismaClientKnownRequestError =>
  new PrismaClientKnownRequestError('Prisma known request error', {
    code,
    clientVersion: 'test',
  });

const makeApplication = (overrides: Partial<ApplicationRecord> = {}): ApplicationRecord => ({
  id: 'application-1',
  date: new Date('2026-01-10'),
  offerId: 'offer-1',
  studentId: 'student-1',
  ...overrides,
});

describe('ApplicationService', () => {
  let service: ApplicationService;
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new ApplicationService(prisma as unknown as PrismaService);
  });

  describe('findAllOfStudent', () => {
    it('returns applications for one student with offers', async () => {
      const applications = [makeApplication()];
      prisma.application.findMany.mockResolvedValueOnce(applications);

      await expect(service.findAllOfStudent('student-1')).resolves.toEqual(applications);
      expect(prisma.application.findMany).toHaveBeenCalledWith({
        where: { studentId: 'student-1' },
        include: { offer: true },
      });
    });
  });

  describe('findAllOfOffer', () => {
    it('returns applications for one offer with submitter details', async () => {
      const applications = [makeApplication()];
      prisma.application.findMany.mockResolvedValueOnce(applications);

      await expect(service.findAllOfOffer('offer-1')).resolves.toEqual(applications);
      expect(prisma.application.findMany).toHaveBeenCalledWith({
        where: { offerId: 'offer-1' },
        include: {
          submittedBy: {
            include: { user: true },
          },
        },
      });
    });
  });

  describe('findOne', () => {
    it('returns one application with relations', async () => {
      const application = makeApplication();
      prisma.application.findUnique.mockResolvedValueOnce(application);

      await expect(service.findOne('application-1')).resolves.toEqual(application);
      expect(prisma.application.findUnique).toHaveBeenCalledWith({
        where: { id: 'application-1' },
        include: {
          offer: true,
          submittedBy: {
            include: { user: true },
          },
        },
      });
    });
  });

  describe('create', () => {
    it('creates an application with offer and student links', async () => {
      const fixedDate = new Date('2026-01-10T00:00:00.000Z');
      jest.useFakeTimers();
      jest.setSystemTime(fixedDate);

      const created = makeApplication();
      prisma.application.create.mockResolvedValueOnce(created);

      await expect(service.create('offer-1', 'user-1')).resolves.toEqual(created);
      expect(prisma.application.create).toHaveBeenCalledWith({
        data: {
          offer: {
            connect: {
              id: 'offer-1',
            },
          },
          submittedBy: {
            connect: {
              userId: 'user-1',
            },
          },
          date: fixedDate,
        },
      });

      jest.useRealTimers();
    });

    it('throws NotFoundException when prisma returns P2025', async () => {
      prisma.application.create.mockRejectedValueOnce(makeKnownRequestError('P2025'));

      await expect(service.create('missing-offer', 'missing-user')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws InternalServerErrorException for unknown errors', async () => {
      prisma.application.create.mockRejectedValueOnce(new Error('Unknown'));

      await expect(service.create('offer-1', 'user-1')).rejects.toBeInstanceOf(InternalServerErrorException);
    });
  });

  describe('delete', () => {
    it('deletes application when requester is owner', async () => {
      const application = {
        ...makeApplication(),
        submittedBy: { userId: 'user-1' },
      };
      prisma.application.findUnique.mockResolvedValueOnce(application);
      prisma.application.delete.mockResolvedValueOnce(makeApplication());

      await expect(service.delete('application-1', 'user-1')).resolves.toEqual(makeApplication());
      expect(prisma.application.delete).toHaveBeenCalledWith({
        where: { id: 'application-1' },
      });
    });

    it('throws NotFoundException when application does not exist', async () => {
      prisma.application.findUnique.mockResolvedValueOnce(null);

      await expect(service.delete('missing-application', 'user-1')).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.application.delete).not.toHaveBeenCalled();
    });

    it('throws ForbiddenException when requester is not owner', async () => {
      prisma.application.findUnique.mockResolvedValueOnce({
        ...makeApplication(),
        submittedBy: { userId: 'another-user' },
      });

      await expect(service.delete('application-1', 'user-1')).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.application.delete).not.toHaveBeenCalled();
    });
  });
});
