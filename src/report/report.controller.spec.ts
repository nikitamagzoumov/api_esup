import { ReportStatus } from '../generated/prisma/enums';
import { ReportController } from './report.controller';
import { ReportService } from './report.service';

type ReportServiceMock = {
  findByStudent: jest.Mock;
  findOne: jest.Mock;
  create: jest.Mock;
  findFile: jest.Mock;
  saveFile: jest.Mock;
  validate: jest.Mock;
};

const createReportServiceMock = (): ReportServiceMock => ({
  findByStudent: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  findFile: jest.fn(),
  saveFile: jest.fn(),
  validate: jest.fn(),
});

describe('ReportController', () => {
  let controller: ReportController;
  let reportService: ReportServiceMock;

  beforeEach(() => {
    reportService = createReportServiceMock();
    controller = new ReportController(reportService as unknown as ReportService);
  });

  it('findByStudent delegates with student id', async () => {
    reportService.findByStudent.mockResolvedValueOnce([{ id: 'report-1' }]);

    await expect(controller.findByStudent('student-1')).resolves.toEqual([{ id: 'report-1' }]);
    expect(reportService.findByStudent).toHaveBeenCalledWith('student-1');
  });

  it('findOne delegates with report id and user', async () => {
    const req = { user: { id: 'student-user-1', role: 'STUDENT' } };
    reportService.findOne.mockResolvedValueOnce({ id: 'report-1' });

    await expect(controller.findOne('report-1', req as never)).resolves.toEqual({ id: 'report-1' });
    expect(reportService.findOne).toHaveBeenCalledWith('report-1', req.user);
  });

  it('create delegates with student id', async () => {
    reportService.create.mockResolvedValueOnce({ id: 'report-1' });

    await expect(controller.create('student-1')).resolves.toEqual({ id: 'report-1' });
    expect(reportService.create).toHaveBeenCalledWith('student-1');
  });

  it('findFile delegates with report id, user and response', async () => {
    const req = { user: { id: 'student-user-1', role: 'STUDENT' } };
    const res = { set: jest.fn() };
    reportService.findFile.mockResolvedValueOnce(undefined);

    await expect(controller.findFile('report-1', req as never, res as never)).resolves.toBeUndefined();
    expect(reportService.findFile).toHaveBeenCalledWith('report-1', req.user, res);
  });

  it('uploadFile delegates with user id, report id and file', async () => {
    const req = { user: { id: 'student-user-1', role: 'STUDENT' } };
    const file = { filename: 'report.pdf' } as Express.Multer.File;
    reportService.saveFile.mockResolvedValueOnce({ id: 'report-1' });

    await expect(controller.uploadFile(req as never, 'report-1', file)).resolves.toEqual({ id: 'report-1' });
    expect(reportService.saveFile).toHaveBeenCalledWith('student-user-1', 'report-1', file);
  });

  it('validate delegates with report id, dto and user context', async () => {
    const req = { user: { id: 'manager-1', role: 'INTERNSHIP_MANAGER' } };
    const dto = { status: ReportStatus.VALIDATED };
    reportService.validate.mockResolvedValueOnce({ id: 'report-1', status: ReportStatus.VALIDATED });

    await expect(controller.validate('report-1', req as never, dto)).resolves.toEqual({
      id: 'report-1',
      status: ReportStatus.VALIDATED,
    });
    expect(reportService.validate).toHaveBeenCalledWith('report-1', dto, 'manager-1', 'INTERNSHIP_MANAGER');
  });
});
