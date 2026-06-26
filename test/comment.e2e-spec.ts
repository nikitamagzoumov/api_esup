import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { AuthGuard } from '../src/auth.guard';
import { CommentController } from '../src/report/comment/comment.controller';
import { CommentService } from '../src/report/comment/comment.service';

type CommentServiceMock = {
  findAllByReport: jest.Mock;
  create: jest.Mock;
};

describe('CommentController (e2e)', () => {
  let app: INestApplication;
  let httpServer: App;
  let commentService: CommentServiceMock;

  beforeAll(async () => {
    commentService = {
      findAllByReport: jest.fn(),
      create: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [CommentController],
      providers: [{ provide: CommentService, useValue: commentService }],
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

  it('GET /api/v1/comment/report/:reportId returns comments for authorized user', async () => {
    commentService.findAllByReport.mockResolvedValueOnce([{ id: 'comment-1' }]);

    await request(httpServer)
      .get('/api/v1/comment/report/report-1')
      .set('x-user-id', 'tutor-1')
      .set('x-user-role', 'TUTOR_TEACHER')
      .expect(200)
      .expect([{ id: 'comment-1' }]);

    expect(commentService.findAllByReport).toHaveBeenCalledWith('report-1', {
      id: 'tutor-1',
      role: 'TUTOR_TEACHER',
    });
  });

  it('POST /api/v1/comment/report/:reportId creates comment with user context', async () => {
    commentService.create.mockResolvedValueOnce({ id: 'comment-1', text: 'Bon travail' });

    await request(httpServer)
      .post('/api/v1/comment/report/report-1')
      .set('x-user-id', 'tutor-1')
      .set('x-user-role', 'TUTOR_TEACHER')
      .send({ text: 'Bon travail' })
      .expect(201)
      .expect({ id: 'comment-1', text: 'Bon travail' });

    expect(commentService.create).toHaveBeenCalledWith('report-1', { text: 'Bon travail' }, 'tutor-1', 'TUTOR_TEACHER');
  });

  it('POST /api/v1/comment/report/:reportId returns 400 for invalid payload', async () => {
    await request(httpServer)
      .post('/api/v1/comment/report/report-1')
      .set('x-user-id', 'tutor-1')
      .set('x-user-role', 'TUTOR_TEACHER')
      .send({ text: '' })
      .expect(400);

    expect(commentService.create).not.toHaveBeenCalled();
  });
});
