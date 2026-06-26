import { NotFoundException } from '@nestjs/common';
import { OfferStatus, Role } from '../generated/prisma/enums';
import { type CreateOfferDto } from './dto/create-offer.dto';
import { type UpdateOfferDto } from './dto/update-offer.dto';
import { type UpdateOfferStatusDto } from './dto/update-offer-status.dto';
import { OfferController } from './offer.controller';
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

type OfferServiceMock = {
  findAll: jest.Mock;
  findOne: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  updateStatus: jest.Mock;
  delete: jest.Mock;
};

const createOfferServiceMock = (): OfferServiceMock => ({
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  updateStatus: jest.fn(),
  delete: jest.fn(),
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

describe('OfferController', () => {
  let controller: OfferController;
  let offerService: OfferServiceMock;

  beforeEach(() => {
    offerService = createOfferServiceMock();
    controller = new OfferController(offerService as unknown as OfferService);
  });

  it('findAll delegates with user role', async () => {
    const offers = [makeOffer()];
    offerService.findAll.mockResolvedValueOnce(offers);

    const req = { user: { id: 'student-1', role: Role.STUDENT } };
    await expect(controller.findAll(req as never)).resolves.toEqual(offers);
    expect(offerService.findAll).toHaveBeenCalledWith(Role.STUDENT);
  });

  it('findOne delegates with id and user role', async () => {
    const offer = makeOffer();
    offerService.findOne.mockResolvedValueOnce(offer);

    const req = { user: { id: 'manager-1', role: Role.INTERNSHIP_MANAGER } };
    await expect(controller.findOne('offer-1', req as never)).resolves.toEqual(offer);
    expect(offerService.findOne).toHaveBeenCalledWith('offer-1', Role.INTERNSHIP_MANAGER);
  });

  it('findOne propagates service NotFoundException', async () => {
    offerService.findOne.mockRejectedValueOnce(new NotFoundException('Offre non trouvée'));

    const req = { user: { id: 'manager-1', role: Role.INTERNSHIP_MANAGER } };
    await expect(controller.findOne('missing-offer', req as never)).rejects.toBeInstanceOf(NotFoundException);
    expect(offerService.findOne).toHaveBeenCalledWith('missing-offer', Role.INTERNSHIP_MANAGER);
  });

  it('create delegates with dto, user id and role', async () => {
    const createOfferDto: CreateOfferDto = {
      url: 'https://example.com/new-offer',
      title: 'Nouvelle offre',
      description: 'Description',
      company: 'ACME',
      address: '2 rue du Test',
      country: 'France',
    };

    const created = makeOffer();
    offerService.create.mockResolvedValueOnce(created);

    const req = { user: { id: 'student-1', role: Role.STUDENT } };
    await expect(controller.create(createOfferDto, req as never)).resolves.toEqual(created);
    expect(offerService.create).toHaveBeenCalledWith(createOfferDto, 'student-1', Role.STUDENT);
  });

  it('update delegates with id and dto', async () => {
    const updateOfferDto: UpdateOfferDto = { title: 'Titre mis a jour' };
    const updated = makeOffer({ title: 'Titre mis a jour' });
    offerService.update.mockResolvedValueOnce(updated);

    await expect(controller.update(updateOfferDto, 'offer-1')).resolves.toEqual(updated);
    expect(offerService.update).toHaveBeenCalledWith('offer-1', updateOfferDto);
  });

  it('updateStatus delegates with id and status dto', async () => {
    const updateOfferStatusDto: UpdateOfferStatusDto = { status: OfferStatus.REFUSED };
    const updated = makeOffer({ status: OfferStatus.REFUSED });
    offerService.updateStatus.mockResolvedValueOnce(updated);

    await expect(controller.updateStatus(updateOfferStatusDto, 'offer-1')).resolves.toEqual(updated);
    expect(offerService.updateStatus).toHaveBeenCalledWith('offer-1', updateOfferStatusDto);
  });

  it('delete delegates with id', async () => {
    const deletionResult = [{ count: 2 }, makeOffer()];
    offerService.delete.mockResolvedValueOnce(deletionResult);

    await expect(controller.delete('offer-1')).resolves.toEqual(deletionResult);
    expect(offerService.delete).toHaveBeenCalledWith('offer-1');
  });
});
