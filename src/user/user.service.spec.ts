import { PrismaService } from '../prisma.service';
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

type PrismaMock = {
  user: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
  };
};

const createPrismaMock = (): PrismaMock => ({
  user: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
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

describe('UserService', () => {
  let service: UserService;
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new UserService(prisma as unknown as PrismaService);
  });

  it('findAll returns all users', async () => {
    const users = [makeUser(), makeUser({ id: 'user-2', role: 'INTERNSHIP_MANAGER' })];
    prisma.user.findMany.mockResolvedValueOnce(users);

    await expect(service.findAll()).resolves.toEqual(users);
    expect(prisma.user.findMany).toHaveBeenCalledTimes(1);
  });

  it('findById returns one user by id', async () => {
    const user = makeUser();
    prisma.user.findUnique.mockResolvedValueOnce(user);

    await expect(service.findById('user-1')).resolves.toEqual(user);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
    });
  });

  it('findByCasId returns one user by casId', async () => {
    const user = makeUser();
    prisma.user.findUnique.mockResolvedValueOnce(user);

    await expect(service.findByCasId('cas123')).resolves.toEqual(user);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { casId: 'cas123' },
    });
  });
});
