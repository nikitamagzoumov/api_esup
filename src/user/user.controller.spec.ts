import { UserController } from './user.controller';
import { UserService } from './user.service';

type UserRecord = {
  id: string;
  casId: string | null;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'STUDENT' | 'TUTOR_TEACHER' | 'INTERNSHIP_MANAGER';
};

type UserServiceMock = {
  findAll: jest.Mock;
  findById: jest.Mock;
  findByCasId: jest.Mock;
};

const createUserServiceMock = (): UserServiceMock => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  findByCasId: jest.fn(),
});

const makeUser = (overrides: Partial<UserRecord> = {}): UserRecord => ({
  id: 'user-1',
  casId: 'cas123',
  email: 'student@test.fr',
  password: 'hashed-password',
  firstName: 'Jean',
  lastName: 'Dupont',
  role: 'STUDENT',
  ...overrides,
});

describe('UserController', () => {
  let controller: UserController;
  let userService: UserServiceMock;

  beforeEach(() => {
    userService = createUserServiceMock();
    controller = new UserController(userService as unknown as UserService);
  });

  it('findAll delegates to service', async () => {
    const users = [makeUser()];
    userService.findAll.mockResolvedValueOnce(users);

    await expect(controller.findAll()).resolves.toEqual(users);
    expect(userService.findAll).toHaveBeenCalledTimes(1);
  });

  it('findById delegates with id', async () => {
    const user = makeUser();
    userService.findById.mockResolvedValueOnce(user);

    await expect(controller.findById('user-1')).resolves.toEqual(user);
    expect(userService.findById).toHaveBeenCalledWith('user-1');
  });

  it('findByCasId delegates with cas id', async () => {
    const user = makeUser();
    userService.findByCasId.mockResolvedValueOnce(user);

    await expect(controller.findByCasId('cas123')).resolves.toEqual(user);
    expect(userService.findByCasId).toHaveBeenCalledWith('cas123');
  });
});
