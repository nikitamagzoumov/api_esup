import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

type ReflectorMock = {
  get: jest.Mock;
};

const createReflectorMock = (): ReflectorMock => ({
  get: jest.fn(),
});

const createContext = (role: string) => ({
  getHandler: () => ({}),
  switchToHttp: () => ({
    getRequest: () => ({
      user: { role },
    }),
  }),
});

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: ReflectorMock;

  beforeEach(() => {
    reflector = createReflectorMock();
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('allows request when no roles are required', () => {
    reflector.get.mockReturnValueOnce(undefined);
    const context = createContext('STUDENT');

    expect(guard.canActivate(context as never)).toBe(true);
  });

  it('allows request when user role is allowed', () => {
    reflector.get.mockReturnValueOnce(['STUDENT', 'INTERNSHIP_MANAGER']);
    const context = createContext('STUDENT');

    expect(guard.canActivate(context as never)).toBe(true);
  });

  it('denies request when user role is not allowed', () => {
    reflector.get.mockReturnValueOnce(['INTERNSHIP_MANAGER']);
    const context = createContext('STUDENT');

    expect(guard.canActivate(context as never)).toBe(false);
  });

  it('matchRoles returns true when role exists', () => {
    expect(guard.matchRoles(['STUDENT'], 'STUDENT')).toBe(true);
  });

  it('matchRoles returns false when role does not exist', () => {
    expect(guard.matchRoles(['INTERNSHIP_MANAGER'], 'STUDENT')).toBe(false);
  });
});
