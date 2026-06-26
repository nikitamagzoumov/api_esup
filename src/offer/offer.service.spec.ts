import {
  ConflictException,
  ForbiddenException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { OfferStatus, Role } from '../generated/prisma/enums';
import { PrismaClientKnownRequestError } from '../generated/prisma/internal/prismaNamespace';
import { PrismaService } from '../prisma.service';
import { type CreateOfferDto } from './dto/create-offer.dto';
import { type UpdateOfferDto } from './dto/update-offer.dto';
import { OfferService } from './offer.service';

jest.mock(
  '../generated/prisma/client',
  () => ({
    PrismaClient: class PrismaClient {},
    OfferStatus: {
      WAITING: 'WAITING',
      AVAILABLE: 'AVAILABLE',
      REFUSED: 'REFUSED',
      PROVIDED: 'PROVIDED',
    },
    Role: {
      STUDENT: 'STUDENT',
      TUTOR_TEACHER: 'TUTOR_TEACHER',
      INTERNSHIP_MANAGER: 'INTERNSHIP_MANAGER',
    },
  }),
);

jest.mock(
  '../generated/prisma/internal/prismaNamespace',
  () => {
    class MockPrismaClientKnownRequestError extends Error {
      code: string;

      constructor(message: string, options: { code: string }) {
        super(message);
        this.name = 'PrismaClientKnownRequestError';
        this.code = options.code;
      }
    }

    return { PrismaClientKnownRequestError: MockPrismaClientKnownRequestError };
  },
);

type Offer = {
  id: string;
  url: string | null;
  title: string | null;
  description: string | null;
  company: string | null;
  status: (typeof OfferStatus)[keyof typeof OfferStatus];
  address: string | null;
  country: string | null;
  filledByUserId: string | null;
};

type PrismaMock = {
  offer: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  application: {
    deleteMany: jest.Mock;
  };
  $transaction: jest.Mock;
};

const createPrismaMock = (): PrismaMock => ({
  offer: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  application: {
    deleteMany: jest.fn(),
  },
  $transaction: jest.fn(),
});

const makeOffer = (overrides: Partial<Offer> = {}): Offer => ({
  id: 'offer-1',
  url: 'https://example.com/offer',
  title: 'Offre test',
  description: 'Description test',
  company: 'ACME',
  status: OfferStatus.AVAILABLE,
  address: '1 rue du Test',
  country: 'France',
  filledByUserId: 'user-1',
  ...overrides,
});

const makeKnownRequestError = (code: string): PrismaClientKnownRequestError =>
  new PrismaClientKnownRequestError('Prisma known request error', {
    code,
    clientVersion: 'test',
  });

describe('OfferService', () => {
  let service: OfferService;
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new OfferService(prisma as unknown as PrismaService);
  });

  describe('findAll', () => {
    it('returns only AVAILABLE offers for STUDENT role', async () => {
      const offers = [makeOffer()];
      prisma.offer.findMany.mockResolvedValueOnce(offers);

      await expect(service.findAll(Role.STUDENT)).resolves.toEqual(offers);
      expect(prisma.offer.findMany).toHaveBeenCalledWith({
        where: { status: OfferStatus.AVAILABLE },
      });
    });

    it('returns all offers for INTERNSHIP_MANAGER role', async () => {
      const offers = [makeOffer(), makeOffer({ id: 'offer-2', status: OfferStatus.WAITING })];
      prisma.offer.findMany.mockResolvedValueOnce(offers);

      await expect(service.findAll(Role.INTERNSHIP_MANAGER)).resolves.toEqual(offers);
      expect(prisma.offer.findMany).toHaveBeenCalledWith({ where: {} });
    });

    it('throws InternalServerErrorException when prisma fails', async () => {
      prisma.offer.findMany.mockRejectedValueOnce(new Error('DB down'));

      await expect(service.findAll(Role.STUDENT)).rejects.toBeInstanceOf(InternalServerErrorException);
    });
  });

  describe('findOne', () => {
    it('returns one offer when found', async () => {
      const offer = makeOffer();
      prisma.offer.findUnique.mockResolvedValueOnce(offer);

      await expect(service.findOne('offer-1', Role.INTERNSHIP_MANAGER)).resolves.toEqual(offer);
      expect(prisma.offer.findUnique).toHaveBeenCalledWith({
        where: { id: 'offer-1' },
      });
    });

    it('throws ForbiddenException when student requests non-available offer', async () => {
      prisma.offer.findUnique.mockResolvedValueOnce(makeOffer({ status: OfferStatus.WAITING }));

      await expect(service.findOne('offer-1', Role.STUDENT)).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('throws NotFoundException when offer does not exist', async () => {
      prisma.offer.findUnique.mockResolvedValueOnce(null);

      await expect(service.findOne('missing-offer', Role.INTERNSHIP_MANAGER)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('create', () => {
    const createOfferDto: CreateOfferDto = {
      url: 'https://example.com/new-offer',
      title: 'Nouvelle offre',
      description: 'Description',
      company: 'ACME',
      address: '2 rue du Test',
      country: 'France',
    };

    it('creates AVAILABLE offer when creator is INTERNSHIP_MANAGER', async () => {
      const created = makeOffer({ status: OfferStatus.AVAILABLE });
      prisma.offer.create.mockResolvedValueOnce(created);

      await expect(service.create(createOfferDto, 'manager-1', Role.INTERNSHIP_MANAGER)).resolves.toEqual(created);
      expect(prisma.offer.create).toHaveBeenCalledWith({
        data: {
          url: createOfferDto.url,
          title: createOfferDto.title,
          description: createOfferDto.description,
          company: createOfferDto.company,
          status: OfferStatus.AVAILABLE,
          address: createOfferDto.address,
          filledBy: { connect: { id: 'manager-1' } },
          country: createOfferDto.country,
        },
      });
    });

    it('creates WAITING offer when creator is STUDENT', async () => {
      const created = makeOffer({ status: OfferStatus.WAITING });
      prisma.offer.create.mockResolvedValueOnce(created);

      await expect(service.create(createOfferDto, 'student-1', Role.STUDENT)).resolves.toEqual(created);
      expect(prisma.offer.create).toHaveBeenCalledWith({
        data: {
          url: createOfferDto.url,
          title: createOfferDto.title,
          description: createOfferDto.description,
          company: createOfferDto.company,
          status: OfferStatus.WAITING,
          address: createOfferDto.address,
          filledBy: { connect: { id: 'student-1' } },
          country: createOfferDto.country,
        },
      });
    });

    it('throws InternalServerErrorException when prisma fails', async () => {
      prisma.offer.create.mockRejectedValueOnce(new Error('DB down'));

      await expect(service.create(createOfferDto, 'user-1', Role.STUDENT)).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });

  describe('update', () => {
    const updateOfferDto: UpdateOfferDto = {
      title: 'Titre modifie',
      company: 'Entreprise modifiee',
    };

    it('updates offer data', async () => {
      const updated = makeOffer({ title: 'Titre modifie', company: 'Entreprise modifiee' });
      prisma.offer.update.mockResolvedValueOnce(updated);

      await expect(service.update('offer-1', updateOfferDto)).resolves.toEqual(updated);
      expect(prisma.offer.update).toHaveBeenCalledWith({
        where: { id: 'offer-1' },
        data: {
          url: undefined,
          title: 'Titre modifie',
          description: undefined,
          company: 'Entreprise modifiee',
          address: undefined,
          country: undefined,
        },
      });
    });

    it('throws NotFoundException when prisma returns P2025', async () => {
      prisma.offer.update.mockRejectedValueOnce(makeKnownRequestError('P2025'));

      await expect(service.update('missing-offer', updateOfferDto)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws InternalServerErrorException for unknown errors', async () => {
      prisma.offer.update.mockRejectedValueOnce(new Error('Unknown'));

      await expect(service.update('offer-1', updateOfferDto)).rejects.toBeInstanceOf(InternalServerErrorException);
    });
  });

  describe('updateStatus', () => {
    it('updates offer status', async () => {
      const updated = makeOffer({ status: OfferStatus.REFUSED });
      prisma.offer.update.mockResolvedValueOnce(updated);

      await expect(service.updateStatus('offer-1', { status: OfferStatus.REFUSED })).resolves.toEqual(updated);
      expect(prisma.offer.update).toHaveBeenCalledWith({
        where: { id: 'offer-1' },
        data: { status: OfferStatus.REFUSED },
      });
    });

    it('throws NotFoundException when prisma returns P2025', async () => {
      prisma.offer.update.mockRejectedValueOnce(makeKnownRequestError('P2025'));

      await expect(service.updateStatus('missing-offer', { status: OfferStatus.AVAILABLE })).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('delete', () => {
    it('deletes applications then offer in a transaction', async () => {
      prisma.application.deleteMany.mockResolvedValueOnce({ count: 2 });
      prisma.offer.delete.mockResolvedValueOnce(makeOffer());
      prisma.$transaction.mockResolvedValueOnce([{ count: 2 }, makeOffer()]);

      await expect(service.delete('offer-1')).resolves.toEqual([{ count: 2 }, makeOffer()]);
      expect(prisma.application.deleteMany).toHaveBeenCalledWith({
        where: { offerId: 'offer-1' },
      });
      expect(prisma.offer.delete).toHaveBeenCalledWith({ where: { id: 'offer-1' } });
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    });

    it('throws NotFoundException when transaction fails with P2025', async () => {
      prisma.application.deleteMany.mockResolvedValueOnce({ count: 0 });
      prisma.offer.delete.mockResolvedValueOnce(makeOffer());
      prisma.$transaction.mockRejectedValueOnce(makeKnownRequestError('P2025'));

      await expect(service.delete('missing-offer')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('throws ConflictException when transaction fails with P2003', async () => {
      prisma.application.deleteMany.mockResolvedValueOnce({ count: 0 });
      prisma.offer.delete.mockResolvedValueOnce(makeOffer());
      prisma.$transaction.mockRejectedValueOnce(makeKnownRequestError('P2003'));

      await expect(service.delete('offer-linked-to-internship')).rejects.toBeInstanceOf(ConflictException);
    });

    it('throws InternalServerErrorException for unknown errors', async () => {
      prisma.application.deleteMany.mockResolvedValueOnce({ count: 0 });
      prisma.offer.delete.mockResolvedValueOnce(makeOffer());
      prisma.$transaction.mockRejectedValueOnce(new Error('DB down'));

      await expect(service.delete('offer-1')).rejects.toBeInstanceOf(InternalServerErrorException);
    });
  });
});
