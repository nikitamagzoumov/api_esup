import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';

import { UserController } from '../src/user/user.controller';
import { UserService } from '../src/user/user.service';

type UserServiceMock = {
  findAll: jest.Mock;
  findById: jest.Mock;
  findByCasId: jest.Mock;
};

describe('UserController (e2e)', () => {
  let app: INestApplication;
  let httpServer: App;
  let userService: UserServiceMock;

  beforeAll(async () => {
    userService = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findByCasId: jest.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [UserController],
      providers: [{ provide: UserService, useValue: userService }],
    }).compile();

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

  it('GET /api/v1/user returns all users', async () => {
    userService.findAll.mockResolvedValueOnce([{ id: 'user-1' }]);

    await request(httpServer)
      .get('/api/v1/user')
      .expect(200)
      .expect([{ id: 'user-1' }]);

    expect(userService.findAll).toHaveBeenCalledTimes(1);
  });

  it('GET /api/v1/user/:id returns one user', async () => {
    userService.findById.mockResolvedValueOnce({ id: 'user-1' });

    await request(httpServer)
      .get('/api/v1/user/user-1')
      .expect(200)
      .expect({ id: 'user-1' });

    expect(userService.findById).toHaveBeenCalledWith('user-1');
  });

  it('GET /api/v1/user/cas/:id returns one user by cas', async () => {
    userService.findByCasId.mockResolvedValueOnce({ id: 'user-1' });

    await request(httpServer)
      .get('/api/v1/user/cas/cas123')
      .expect(200)
      .expect({ id: 'user-1' });

    expect(userService.findByCasId).toHaveBeenCalledWith('cas123');
  });
});
