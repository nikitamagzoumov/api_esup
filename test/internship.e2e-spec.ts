import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { AuthGuard } from '../src/auth.guard';
import { InternshipController } from '../src/internship/internship.controller';
import { InternshipService } from '../src/internship/internship.service';
import { RolesGuard } from '../src/roles.guard';

type InternshipServiceMock = {
  findAll: jest.Mock;
  findOne: jest.Mock;
  create: jest.Mock;
  assignTutor: jest.Mock;
};

describe('InternshipController (e2e)', () => {
  let app: INestApplication;
  let httpServer: App;
  let internshipService: InternshipServiceMock;

  beforeAll(async () => {
    internshipService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      assignTutor: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [InternshipController],
      providers: [{ provide: InternshipService, useValue: internshipService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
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

  it('POST /api/v1/internship/student/:studentId creates internship with auto offer', async () => {
    internshipService.create.mockResolvedValueOnce({ id: 'internship-1', offerId: 'auto-offer-1' });

    await request(httpServer)
      .post('/api/v1/internship/student/student-1')
      .expect(201)
      .expect({ id: 'internship-1', offerId: 'auto-offer-1' });

    expect(internshipService.create).toHaveBeenCalledWith('student-1');
  });

  it('POST /api/v1/internship/student/:studentId/offer/:offerId creates internship with explicit offer', async () => {
    internshipService.create.mockResolvedValueOnce({ id: 'internship-1', offerId: 'offer-1' });

    await request(httpServer)
      .post('/api/v1/internship/student/student-1/offer/offer-1')
      .expect(201)
      .expect({ id: 'internship-1', offerId: 'offer-1' });

    expect(internshipService.create).toHaveBeenCalledWith('student-1', 'offer-1');
  });

  it('PUT /api/v1/internship/student/:studentId/tutor/:tutorId assigns tutor', async () => {
    internshipService.assignTutor.mockResolvedValueOnce({ id: 'internship-1', supervisorId: 'tutor-1' });

    await request(httpServer)
      .put('/api/v1/internship/student/student-1/tutor/tutor-1')
      .expect(200)
      .expect({ id: 'internship-1', supervisorId: 'tutor-1' });

    expect(internshipService.assignTutor).toHaveBeenCalledWith('student-1', 'tutor-1');
  });
});
