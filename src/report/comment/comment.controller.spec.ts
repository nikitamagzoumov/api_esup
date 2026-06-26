import { CommentController } from './comment.controller';
import { CommentService } from './comment.service';

type CommentServiceMock = {
  findAllByReport: jest.Mock;
  create: jest.Mock;
};

const createCommentServiceMock = (): CommentServiceMock => ({
  findAllByReport: jest.fn(),
  create: jest.fn(),
});

describe('CommentController', () => {
  let controller: CommentController;
  let commentService: CommentServiceMock;

  beforeEach(() => {
    commentService = createCommentServiceMock();
    controller = new CommentController(commentService as unknown as CommentService);
  });

  it('findAllByReport delegates with report id and user', async () => {
    const req = { user: { id: 'student-user-1', role: 'STUDENT' } };
    commentService.findAllByReport.mockResolvedValueOnce([{ id: 'comment-1' }]);

    await expect(controller.findAllByReport('report-1', req as never)).resolves.toEqual([{ id: 'comment-1' }]);
    expect(commentService.findAllByReport).toHaveBeenCalledWith('report-1', req.user);
  });

  it('create delegates with report id, dto and user context', async () => {
    const req = { user: { id: 'tutor-1', role: 'TUTOR_TEACHER' } };
    const dto = { text: 'Bon travail' };
    commentService.create.mockResolvedValueOnce({ id: 'comment-1' });

    await expect(controller.create('report-1', dto, req as never)).resolves.toEqual({ id: 'comment-1' });
    expect(commentService.create).toHaveBeenCalledWith('report-1', dto, 'tutor-1', 'TUTOR_TEACHER');
  });
});
