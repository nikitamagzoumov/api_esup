import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { AuthGuard } from '../src/auth.guard';
import { ReportStatus } from '../src/generated/prisma/enums';
import { RolesGuard } from '../src/roles.guard';
import { ReportController } from '../src/report/report.controller';
import { ReportService } from '../src/report/report.service';

type ReportServiceMock = {
  findByStudent: jest.Mock;
  findOne: jest.Mock;
  create: jest.Mock;
  findFile: jest.Mock;
  saveFile: jest.Mock;
  validate: jest.Mock;
};

describe('ReportController (e2e)', () => {
  let app: INestApplication;
  let httpServer: App;
  let reportService: ReportServiceMock;

  beforeAll(async () => {
    reportService = {
      findByStudent: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      findFile: jest.fn(),
      saveFile: jest.fn(),
      validate: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [ReportController],
      providers: [{ provide: ReportService, useValue: reportService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({
        canActivate: (context: { switchToHttp: () => { getRequest: () => Record<string, unknown> } }) => {
          const req = context.switchToHttp().getRequest();
          const userId = (req.headers as Record<string, string | undefined>)['x-user-id'] ?? 'student-user-1';
          const userRole = (req.headers as Record<string, string | undefined>)['x-user-role'] ?? 'STUDENT';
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

  it('POST /api/v1/report/student/:studentId creates report for student', async () => {
    reportService.create.mockResolvedValueOnce({ id: 'report-1' });

    await request(httpServer)
      .post('/api/v1/report/student/student-1')
      .set('x-user-role', 'INTERNSHIP_MANAGER')
      .expect(201)
      .expect({ id: 'report-1' });

    expect(reportService.create).toHaveBeenCalledWith('student-1');
  });

  it('PATCH /api/v1/report/:reportId/validation validates report and forwards user context', async () => {
    reportService.validate.mockResolvedValueOnce({ id: 'report-1', status: ReportStatus.VALIDATED });

    await request(httpServer)
      .patch('/api/v1/report/report-1/validation')
      .set('x-user-id', 'manager-1')
      .set('x-user-role', 'INTERNSHIP_MANAGER')
      .send({ status: ReportStatus.VALIDATED })
      .expect(200)
      .expect({ id: 'report-1', status: ReportStatus.VALIDATED });

    expect(reportService.validate).toHaveBeenCalledWith(
      'report-1',
      { status: ReportStatus.VALIDATED },
      'manager-1',
      'INTERNSHIP_MANAGER',
    );
  });

  it('PATCH /api/v1/report/:reportId/validation returns 400 for invalid payload', async () => {
    await request(httpServer)
      .patch('/api/v1/report/report-1/validation')
      .set('x-user-id', 'manager-1')
      .set('x-user-role', 'INTERNSHIP_MANAGER')
      .send({ status: 'INVALID_STATUS' })
      .expect(400);

    expect(reportService.validate).not.toHaveBeenCalled();
  });
});
