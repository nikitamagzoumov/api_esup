import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthGuard } from './auth.guard';

type JwtServiceMock = {
  verify: jest.Mock;
};

const createJwtServiceMock = (): JwtServiceMock => ({
  verify: jest.fn(),
});

const createContext = (authorization?: string) => {
  const request: { headers: { authorization?: string }; user?: { id: string; role: string } } = {
    headers: { authorization },
  };

  const context = {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  };

  return { context, request };
};

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let jwtService: JwtServiceMock;

  beforeEach(() => {
    jwtService = createJwtServiceMock();
    guard = new AuthGuard(jwtService as unknown as JwtService);
  });

  it('allows request and injects user when token is valid', () => {
    jwtService.verify.mockReturnValueOnce({ sub: 'user-1', role: 'STUDENT' });
    const { context, request } = createContext('Bearer valid-token');

    expect(guard.canActivate(context as never)).toBe(true);
    expect(jwtService.verify).toHaveBeenCalledWith('valid-token');
    expect(request.user).toEqual({ id: 'user-1', role: 'STUDENT' });
  });

  it('throws UnauthorizedException when authorization header is missing', () => {
    const { context } = createContext();

    expect(() => guard.canActivate(context as never)).toThrow(UnauthorizedException);
    expect(jwtService.verify).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException when token is invalid', () => {
    jwtService.verify.mockImplementationOnce(() => {
      throw new Error('invalid token');
    });
    const { context } = createContext('Bearer invalid-token');

    expect(() => guard.canActivate(context as never)).toThrow(UnauthorizedException);
  });
});
