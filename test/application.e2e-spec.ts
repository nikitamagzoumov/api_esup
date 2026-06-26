import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { ApplicationController } from '../src/application/application.controller';
import { ApplicationService } from '../src/application/application.service';
import { AuthGuard } from '../src/auth.guard';

type ApplicationServiceMock = {
  findAllOfStudent: jest.Mock;
  findAllOfOffer: jest.Mock;
  findOne: jest.Mock;
  create: jest.Mock;
  delete: jest.Mock;
};

describe('ApplicationController (e2e)', () => {
  let app: INestApplication;
  let httpServer: App;
  let applicationService: ApplicationServiceMock;

  beforeAll(async () => {
    applicationService = {
      findAllOfStudent: jest.fn(),
      findAllOfOffer: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [ApplicationController],
      providers: [{ provide: ApplicationService, useValue: applicationService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({
        canActivate: (context: { switchToHttp: () => { getRequest: () => Record<string, unknown> } }) => {
          const req = context.switchToHttp().getRequest();
          const userId = (req.headers as Record<string, string | undefined>)['x-user-id'] ?? 'student-1';
          const userRole = (req.headers as Record<string, string | undefined>)['x-user-role'] ?? 'STUDENT';
          req.user = { id: userId, role: userRole };
          return true;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
    httpServer = app.getHttpServer() as App;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /api/v1/application/:offerId forwards authenticated user id to service', async () => {
    applicationService.create.mockResolvedValueOnce({ id: 'application-1' });

    await request(httpServer)
      .post('/api/v1/application/offer-1')
      .set('x-user-id', 'student-99')
      .set('x-user-role', 'STUDENT')
      .expect(201)
      .expect({ id: 'application-1' });

    expect(applicationService.create).toHaveBeenCalledWith('offer-1', 'student-99');
  });

  it('DELETE /api/v1/application/:id forwards authenticated user id to service', async () => {
    applicationService.delete.mockResolvedValueOnce({ id: 'application-1' });

    await request(httpServer)
      .delete('/api/v1/application/application-1')
      .set('x-user-id', 'student-99')
      .set('x-user-role', 'STUDENT')
      .expect(200)
      .expect({ id: 'application-1' });

    expect(applicationService.delete).toHaveBeenCalledWith('application-1', 'student-99');
  });
});
