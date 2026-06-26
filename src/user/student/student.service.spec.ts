import { PrismaService } from '../../prisma.service';
import { StudentService } from './student.service';

type StudentRecord = {
  id: string;
  userId: string;
};

type PrismaMock = {
  student: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
  };
};

const createPrismaMock = (): PrismaMock => ({
  student: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
});

const makeStudent = (overrides: Partial<StudentRecord> = {}): StudentRecord => ({
  id: 'student-1',
  userId: 'user-1',
  ...overrides,
});

describe('StudentService', () => {
  let service: StudentService;
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new StudentService(prisma as unknown as PrismaService);
  });

  it('findAll returns students with related user', async () => {
    const students = [makeStudent()];
    prisma.student.findMany.mockResolvedValueOnce(students);

    await expect(service.findAll()).resolves.toEqual(students);
    expect(prisma.student.findMany).toHaveBeenCalledWith({
      include: {
        user: true,
      },
    });
  });

  it('findOne returns one student with relations', async () => {
    const student = makeStudent();
    prisma.student.findUnique.mockResolvedValueOnce(student);

    await expect(service.findOne('student-1')).resolves.toEqual(student);
    expect(prisma.student.findUnique).toHaveBeenCalledWith({
      where: { id: 'student-1' },
      include: {
        user: true,
        reports: true,
        internship: {
          include: {
            supervisor: true,
          },
        },
      },
    });
  });

  it('findByTutor returns students supervised by tutor with next report', async () => {
    const students = [makeStudent()];
    const fixedDate = new Date('2026-01-10T00:00:00.000Z');

    jest.useFakeTimers();
    jest.setSystemTime(fixedDate);

    prisma.student.findMany.mockResolvedValueOnce(students);

    await expect(service.findByTutor('tutor-1')).resolves.toEqual(students);
    expect(prisma.student.findMany).toHaveBeenCalledWith({
      where: {
        internship: {
          supervisorId: 'tutor-1',
        },
      },
      include: {
        user: true,
        reports: {
          where: {
            deadline: { gt: fixedDate },
          },
          orderBy: {
            deadline: 'asc',
          },
          take: 1,
        },
      },
    });

    jest.useRealTimers();
  });
});
