import { StudentController } from './student.controller';
import { StudentService } from './student.service';

type StudentRecord = {
  id: string;
  userId: string;
};

type StudentServiceMock = {
  findAll: jest.Mock;
  findOne: jest.Mock;
  findByTutor: jest.Mock;
};

const createStudentServiceMock = (): StudentServiceMock => ({
  findAll: jest.fn(),
  findOne: jest.fn(),
  findByTutor: jest.fn(),
});

const makeStudent = (overrides: Partial<StudentRecord> = {}): StudentRecord => ({
  id: 'student-1',
  userId: 'user-1',
  ...overrides,
});

describe('StudentController', () => {
  let controller: StudentController;
  let studentService: StudentServiceMock;

  beforeEach(() => {
    studentService = createStudentServiceMock();
    controller = new StudentController(studentService as unknown as StudentService);
  });

  it('findAll delegates to service', async () => {
    const students = [makeStudent()];
    studentService.findAll.mockResolvedValueOnce(students);

    await expect(controller.findAll()).resolves.toEqual(students);
    expect(studentService.findAll).toHaveBeenCalledTimes(1);
  });

  it('findOne delegates with student id', async () => {
    const student = makeStudent();
    studentService.findOne.mockResolvedValueOnce(student);

    await expect(controller.findOne('student-1')).resolves.toEqual(student);
    expect(studentService.findOne).toHaveBeenCalledWith('student-1');
  });

  it('findAllByTutor delegates with tutor user id', async () => {
    const students = [makeStudent()];
    studentService.findByTutor.mockResolvedValueOnce(students);

    await expect(controller.findAllByTutor('tutor-1')).resolves.toEqual(students);
    expect(studentService.findByTutor).toHaveBeenCalledWith('tutor-1');
  });
});
