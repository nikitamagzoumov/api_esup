import { InternshipController } from './internship.controller';
import { InternshipService } from './internship.service';

type InternshipRecord = {
  id: string;
  studentId: string;
  offerId: string;
  supervisorId: string | null;
};

type InternshipServiceMock = {
  findAll: jest.Mock;
  findOne: jest.Mock;
  create: jest.Mock;
  assignTutor: jest.Mock;
};

const createInternshipServiceMock = (): InternshipServiceMock => ({
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  assignTutor: jest.fn(),
});

const makeInternship = (overrides: Partial<InternshipRecord> = {}): InternshipRecord => ({
  id: 'internship-1',
  studentId: 'student-1',
  offerId: 'offer-1',
  supervisorId: null,
  ...overrides,
});

describe('InternshipController', () => {
  let controller: InternshipController;
  let internshipService: InternshipServiceMock;

  beforeEach(() => {
    internshipService = createInternshipServiceMock();
    controller = new InternshipController(internshipService as unknown as InternshipService);
  });

  it('findAll delegates to service', async () => {
    const internships = [makeInternship()];
    internshipService.findAll.mockResolvedValueOnce(internships);

    await expect(controller.findAll()).resolves.toEqual(internships);
    expect(internshipService.findAll).toHaveBeenCalledTimes(1);
  });

  it('findOne delegates with internship id', async () => {
    const internship = makeInternship();
    internshipService.findOne.mockResolvedValueOnce(internship);

    await expect(controller.findOne('internship-1')).resolves.toEqual(internship);
    expect(internshipService.findOne).toHaveBeenCalledWith('internship-1');
  });

  it('createWithAutoOffer delegates with studentId only', async () => {
    const internship = makeInternship({ offerId: 'auto-offer-1' });
    internshipService.create.mockResolvedValueOnce(internship);

    await expect(controller.createWithAutoOffer('student-1')).resolves.toEqual(internship);
    expect(internshipService.create).toHaveBeenCalledWith('student-1');
  });

  it('create delegates with studentId and offerId', async () => {
    const internship = makeInternship();
    internshipService.create.mockResolvedValueOnce(internship);

    await expect(controller.create('student-1', 'offer-1')).resolves.toEqual(internship);
    expect(internshipService.create).toHaveBeenCalledWith('student-1', 'offer-1');
  });

  it('assignTutor delegates with studentId and tutorId', async () => {
    const internship = makeInternship({ supervisorId: 'tutor-1' });
    internshipService.assignTutor.mockResolvedValueOnce(internship);

    await expect(controller.assignTutor('student-1', 'tutor-1')).resolves.toEqual(internship);
    expect(internshipService.assignTutor).toHaveBeenCalledWith('student-1', 'tutor-1');
  });
});
