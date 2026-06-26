import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { AuthGuard } from '../src/auth.guard';
import { RolesGuard } from '../src/roles.guard';
import { StudentController } from '../src/user/student/student.controller';
import { StudentService } from '../src/user/student/student.service';

type StudentServiceMock = {
  findAll: jest.Mock;
  findOne: jest.Mock;
  findByTutor: jest.Mock;
};

describe('StudentController (e2e)', () => {
  let app: INestApplication;
  let httpServer: App;
  let studentService: StudentServiceMock;

  beforeAll(async () => {
    studentService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      findByTutor: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [StudentController],
      providers: [{ provide: StudentService, useValue: studentService }],
    })
      .overrideGuard(AuthGuard)
      .useValue({
        canActivate: (context: { switchToHttp: () => { getRequest: () => Record<string, unknown> } }) => {
          const req = context.switchToHttp().getRequest();
          const userId = (req.headers as Record<string, string | undefined>)['x-user-id'] ?? 'tutor-1';
          const userRole = (req.headers as Record<string, string | undefined>)['x-user-role'] ?? 'TUTOR_TEACHER';
          req.user = { id: userId, role: userRole };
          return true;
        },
      })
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

  it('GET /api/v1/student returns all students', async () => {
    studentService.findAll.mockResolvedValueOnce([{ id: 'student-1' }]);

    await request(httpServer)
      .get('/api/v1/student')
      .expect(200)
      .expect([{ id: 'student-1' }]);

    expect(studentService.findAll).toHaveBeenCalledTimes(1);
  });

  it('GET /api/v1/student/:id returns one student', async () => {
    studentService.findOne.mockResolvedValueOnce({ id: 'student-1' });

    await request(httpServer)
      .get('/api/v1/student/student-1')
      .expect(200)
      .expect({ id: 'student-1' });

    expect(studentService.findOne).toHaveBeenCalledWith('student-1');
  });

  it('GET /api/v1/student/tutor/:userId returns students for tutor', async () => {
    studentService.findByTutor.mockResolvedValueOnce([{ id: 'student-1' }]);

    await request(httpServer)
      .get('/api/v1/student/tutor/tutor-1')
      .set('x-user-id', 'tutor-1')
      .set('x-user-role', 'TUTOR_TEACHER')
      .expect(200)
      .expect([{ id: 'student-1' }]);

    expect(studentService.findByTutor).toHaveBeenCalledWith('tutor-1');
  });
});
