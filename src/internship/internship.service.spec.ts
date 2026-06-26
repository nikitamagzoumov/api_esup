import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { OfferStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma.service';
import { InternshipService } from './internship.service';

type InternshipRecord = {
  id: string;
  studentId: string;
  offerId: string;
  supervisorId: string | null;
};

type PrismaTxMock = {
  student: {
    findUnique: jest.Mock;
  };
  internship: {
    findUnique: jest.Mock;
    create: jest.Mock;
  };
  offer: {
    findUnique: jest.Mock;
    create: jest.Mock;
  };
};

type PrismaMock = {
  internship: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    findFirst: jest.Mock;
    update: jest.Mock;
  };
  $transaction: jest.Mock;
};

const createPrismaMock = (): PrismaMock => ({
  internship: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  $transaction: jest.fn(),
});

const createTxMock = (): PrismaTxMock => ({
  student: {
    findUnique: jest.fn(),
  },
  internship: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  offer: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
});

const makeInternship = (overrides: Partial<InternshipRecord> = {}): InternshipRecord => ({
  id: 'internship-1',
  studentId: 'student-1',
  offerId: 'offer-1',
  supervisorId: null,
  ...overrides,
});

describe('InternshipService', () => {
  let service: InternshipService;
  let prisma: PrismaMock;
  let tx: PrismaTxMock;

  beforeEach(() => {
    prisma = createPrismaMock();
    tx = createTxMock();
    prisma.$transaction.mockImplementation(async (cb: (trx: PrismaTxMock) => Promise<unknown>) => cb(tx));
    service = new InternshipService(prisma as unknown as PrismaService);
  });

  describe('findAll', () => {
    it('returns all internships', async () => {
      const internships = [makeInternship()];
      prisma.internship.findMany.mockResolvedValueOnce(internships);

      await expect(service.findAll()).resolves.toEqual(internships);
      expect(prisma.internship.findMany).toHaveBeenCalledTimes(1);
    });
  });

  describe('findOne', () => {
    it('returns one internship with offer relation', async () => {
      const internship = makeInternship();
      prisma.internship.findUnique.mockResolvedValueOnce(internship);

      await expect(service.findOne('internship-1')).resolves.toEqual(internship);
      expect(prisma.internship.findUnique).toHaveBeenCalledWith({
        where: { id: 'internship-1' },
        include: { offer: true },
      });
    });
  });

  describe('create', () => {
    it('creates internship with explicit offer when all constraints pass', async () => {
      tx.student.findUnique.mockResolvedValueOnce({ id: 'student-1' });
      tx.internship.findUnique.mockResolvedValueOnce(null);
      tx.offer.findUnique.mockResolvedValueOnce({ id: 'offer-1', internship: null });
      tx.internship.create.mockResolvedValueOnce(makeInternship());

      await expect(service.create('student-1', 'offer-1')).resolves.toEqual(makeInternship());
      expect(tx.offer.create).not.toHaveBeenCalled();
    });

    it('creates internship with auto PROVIDED offer when offerId is missing', async () => {
      tx.student.findUnique.mockResolvedValueOnce({ id: 'student-1' });
      tx.internship.findUnique.mockResolvedValueOnce(null);
      tx.offer.create.mockResolvedValueOnce({ id: 'auto-offer-1' });
      tx.internship.create.mockResolvedValueOnce(makeInternship({ offerId: 'auto-offer-1' }));

      await expect(service.create('student-1')).resolves.toEqual(makeInternship({ offerId: 'auto-offer-1' }));
      expect(tx.offer.create).toHaveBeenCalledWith({
        data: { status: OfferStatus.PROVIDED },
        select: { id: true },
      });
      expect(tx.internship.create).toHaveBeenCalledWith({
        data: {
          studentId: 'student-1',
          offerId: 'auto-offer-1',
        },
        include: {
          offer: true,
          carriedBy: {
            include: {
              user: true,
            },
          },
        },
      });
    });

    it('throws NotFoundException when student does not exist', async () => {
      tx.student.findUnique.mockResolvedValueOnce(null);

      await expect(service.create('missing-student', 'offer-1')).rejects.toBeInstanceOf(NotFoundException);
      expect(tx.internship.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException when student already has internship', async () => {
      tx.student.findUnique.mockResolvedValueOnce({ id: 'student-1' });
      tx.internship.findUnique.mockResolvedValueOnce({ id: 'internship-existing' });

      await expect(service.create('student-1', 'offer-1')).rejects.toBeInstanceOf(ConflictException);
      expect(tx.internship.create).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when provided offer does not exist', async () => {
      tx.student.findUnique.mockResolvedValueOnce({ id: 'student-1' });
      tx.internship.findUnique.mockResolvedValueOnce(null);
      tx.offer.findUnique.mockResolvedValueOnce(null);

      await expect(service.create('student-1', 'missing-offer')).rejects.toBeInstanceOf(NotFoundException);
      expect(tx.internship.create).not.toHaveBeenCalled();
    });

    it('throws ConflictException when offer is already linked to internship', async () => {
      tx.student.findUnique.mockResolvedValueOnce({ id: 'student-1' });
      tx.internship.findUnique.mockResolvedValueOnce(null);
      tx.offer.findUnique.mockResolvedValueOnce({
        id: 'offer-1',
        internship: { id: 'internship-existing' },
      });

      await expect(service.create('student-1', 'offer-1')).rejects.toBeInstanceOf(ConflictException);
      expect(tx.internship.create).not.toHaveBeenCalled();
    });
  });

  describe('assignTutor', () => {
    it('assigns tutor when internship exists for student', async () => {
      prisma.internship.findFirst.mockResolvedValueOnce({ id: 'internship-1' });
      prisma.internship.update.mockResolvedValueOnce(makeInternship({ supervisorId: 'tutor-1' }));

      await expect(service.assignTutor('student-1', 'tutor-1')).resolves.toEqual(
        makeInternship({ supervisorId: 'tutor-1' }),
      );
      expect(prisma.internship.update).toHaveBeenCalledWith({
        where: { id: 'internship-1' },
        data: { supervisorId: 'tutor-1' },
        include: {
          carriedBy: {
            include: {
              user: true,
            },
          },
        },
      });
    });

    it('throws ForbiddenException when student has no internship', async () => {
      prisma.internship.findFirst.mockResolvedValueOnce(null);

      await expect(service.assignTutor('student-1', 'tutor-1')).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.internship.update).not.toHaveBeenCalled();
    });
  });
});
