import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';

type AuthServiceMock = {
  login: jest.Mock;
};

describe('AuthController (e2e)', () => {
  let app: INestApplication;
  let httpServer: App;
  let authService: AuthServiceMock;

  beforeAll(async () => {
    authService = {
      login: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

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

  it('POST /api/v1/auth/login returns access token when credentials are valid', async () => {
    authService.login.mockResolvedValueOnce({ access_token: 'jwt-token' });

    await request(httpServer)
      .post('/api/v1/auth/login')
      .send({ email: 'student@test.fr', password: 'password' })
      .expect(201)
      .expect({ access_token: 'jwt-token' });

    expect(authService.login).toHaveBeenCalledWith('student@test.fr', 'password');
  });
});
