import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { OfferStatus, Role } from '../src/generated/prisma/enums';

jest.mock(
  '../src/generated/prisma/client',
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
  '../src/generated/prisma/internal/prismaNamespace',
  () => {
    class MockPrismaClientKnownRequestError extends Error {
      code: string;

      constructor(message: string, options: { code: string; clientVersion: string }) {
        super(message);
        this.name = 'PrismaClientKnownRequestError';
        this.code = options.code;
      }
    }

    return { PrismaClientKnownRequestError: MockPrismaClientKnownRequestError };
  },
);

import { AuthGuard } from '../src/auth.guard';
import { OfferController } from '../src/offer/offer.controller';
import { OfferService } from '../src/offer/offer.service';
import { RolesGuard } from '../src/roles.guard';

type OfferServiceMock = {
  findAll: jest.Mock;
  findOne: jest.Mock;
  create: jest.Mock;
  update: jest.Mock;
  updateStatus: jest.Mock;
  delete: jest.Mock;
};

describe('OfferController (e2e)', () => {
  let app: INestApplication;
  let httpServer: App;
  let offerService: OfferServiceMock;

  beforeAll(async () => {
    offerService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateStatus: jest.fn(),
      delete: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [OfferController],
      providers: [{ provide: OfferService, useValue: offerService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({
        canActivate: (context: { switchToHttp: () => { getRequest: () => Record<string, unknown> } }) => {
          const req = context.switchToHttp().getRequest();
          const userRole = (req.headers as Record<string, string | undefined>)['x-user-role'] ?? Role.STUDENT;
          const userId = (req.headers as Record<string, string | undefined>)['x-user-id'] ?? 'student-1';
          req.user = { id: userId, role: userRole };
          return true;
        },
      })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe());
    await app.init();
    httpServer = app.getHttpServer() as App;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/offer returns offers and forwards user role', async () => {
    offerService.findAll.mockResolvedValueOnce([{ id: 'offer-1', status: OfferStatus.AVAILABLE }]);

    await request(httpServer)
      .get('/api/v1/offer')
      .set('x-user-role', Role.STUDENT)
      .expect(200)
      .expect([{ id: 'offer-1', status: OfferStatus.AVAILABLE }]);

    expect(offerService.findAll).toHaveBeenCalledWith(Role.STUDENT);
  });

  it('GET /api/v1/offer/:id returns one offer and forwards role', async () => {
    offerService.findOne.mockResolvedValueOnce({ id: 'offer-42', status: OfferStatus.AVAILABLE });

    await request(httpServer)
      .get('/api/v1/offer/offer-42')
      .set('x-user-role', Role.INTERNSHIP_MANAGER)
      .expect(200)
      .expect({ id: 'offer-42', status: OfferStatus.AVAILABLE });

    expect(offerService.findOne).toHaveBeenCalledWith('offer-42', Role.INTERNSHIP_MANAGER);
  });

  it('POST /api/v1/offer creates an offer and forwards user context', async () => {
    const payload = {
      url: 'https://example.com/new-offer',
      title: 'Nouvelle offre',
      description: 'Description',
      company: 'ACME',
      address: '2 rue du Test',
      country: 'France',
    };

    offerService.create.mockResolvedValueOnce({ id: 'offer-created', ...payload, status: OfferStatus.WAITING });

    await request(httpServer)
      .post('/api/v1/offer')
      .set('x-user-role', Role.STUDENT)
      .set('x-user-id', 'student-99')
      .send(payload)
      .expect(201)
      .expect({ id: 'offer-created', ...payload, status: OfferStatus.WAITING });

    expect(offerService.create).toHaveBeenCalledWith(payload, 'student-99', Role.STUDENT);
  });

  it('POST /api/v1/offer validates payload with ValidationPipe', async () => {
    await request(httpServer)
      .post('/api/v1/offer')
      .set('x-user-role', Role.STUDENT)
      .send({ url: 'https://example.com/new-offer' })
      .expect(400);

    expect(offerService.create).not.toHaveBeenCalled();
  });

  it('PATCH /api/v1/offer/status/:id updates status', async () => {
    offerService.updateStatus.mockResolvedValueOnce({ id: 'offer-1', status: OfferStatus.REFUSED });

    await request(httpServer)
      .patch('/api/v1/offer/status/offer-1')
      .set('x-user-role', Role.INTERNSHIP_MANAGER)
      .send({ status: OfferStatus.REFUSED })
      .expect(200)
      .expect({ id: 'offer-1', status: OfferStatus.REFUSED });

    expect(offerService.updateStatus).toHaveBeenCalledWith('offer-1', { status: OfferStatus.REFUSED });
  });
});
