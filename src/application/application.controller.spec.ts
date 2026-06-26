import { ApplicationController } from './application.controller';
import { ApplicationService } from './application.service';

type ApplicationRecord = {
  id: string;
  date: Date;
  offerId: string;
  studentId: string;
};

type ApplicationServiceMock = {
  findAllOfStudent: jest.Mock;
  findAllOfOffer: jest.Mock;
  findOne: jest.Mock;
  create: jest.Mock;
  delete: jest.Mock;
};

const createApplicationServiceMock = (): ApplicationServiceMock => ({
  findAllOfStudent: jest.fn(),
  findAllOfOffer: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  delete: jest.fn(),
});

const makeApplication = (overrides: Partial<ApplicationRecord> = {}): ApplicationRecord => ({
  id: 'application-1',
  date: new Date('2026-01-10'),
  offerId: 'offer-1',
  studentId: 'student-1',
  ...overrides,
});

describe('ApplicationController', () => {
  let controller: ApplicationController;
  let applicationService: ApplicationServiceMock;

  beforeEach(() => {
    applicationService = createApplicationServiceMock();
    controller = new ApplicationController(applicationService as unknown as ApplicationService);
  });

  it('findAllOfStudent delegates with studentId', async () => {
    const applications = [makeApplication()];
    applicationService.findAllOfStudent.mockResolvedValueOnce(applications);

    await expect(controller.findAllOfStudent('student-1')).resolves.toEqual(applications);
    expect(applicationService.findAllOfStudent).toHaveBeenCalledWith('student-1');
  });

  it('findAllOfOffer delegates with offerId', async () => {
    const applications = [makeApplication()];
    applicationService.findAllOfOffer.mockResolvedValueOnce(applications);

    await expect(controller.findAllOfOffer('offer-1')).resolves.toEqual(applications);
    expect(applicationService.findAllOfOffer).toHaveBeenCalledWith('offer-1');
  });

  it('findOne delegates with application id', async () => {
    const application = makeApplication();
    applicationService.findOne.mockResolvedValueOnce(application);

    await expect(controller.findOne('application-1')).resolves.toEqual(application);
    expect(applicationService.findOne).toHaveBeenCalledWith('application-1');
  });

  it('create delegates with offerId and user id', async () => {
    const application = makeApplication();
    applicationService.create.mockResolvedValueOnce(application);

    const req = { user: { id: 'user-1', role: 'STUDENT' } };
    await expect(controller.create('offer-1', req as never)).resolves.toEqual(application);
    expect(applicationService.create).toHaveBeenCalledWith('offer-1', 'user-1');
  });

  it('delete delegates with application id and user id', async () => {
    const application = makeApplication();
    applicationService.delete.mockResolvedValueOnce(application);

    const req = { user: { id: 'user-1', role: 'STUDENT' } };
    await expect(controller.delete('application-1', req as never)).resolves.toEqual(application);
    expect(applicationService.delete).toHaveBeenCalledWith('application-1', 'user-1');
  });
});
