/* eslint-disable @typescript-eslint/unbound-method */
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import type { Response } from 'express';

type AuthServiceMock = {
  casCallback: jest.Mock;
};

const createAuthServiceMock = (): AuthServiceMock => ({
  casCallback: jest.fn(),
});

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthServiceMock;

  beforeEach(() => {
    authService = createAuthServiceMock();
    controller = new AuthController(authService as unknown as AuthService);
  });

  it('delegates casCallback and redirects to frontend with token', async () => {
    authService.casCallback.mockResolvedValueOnce('mocked-token');

    const res = {
      cookie: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response;

    await controller.casCallback('ST-12345', res);

    expect(authService.casCallback).toHaveBeenCalledWith('ST-12345');
    expect(res.cookie).toHaveBeenCalledWith('access_token', 'mocked-token', {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });
    expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('/auth/callback?token=mocked-token'));
  });
});
