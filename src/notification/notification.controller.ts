import { Controller, Get, Param, Patch, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth.guard';
import { NotificationService } from './notification.service';

@UseGuards(AuthGuard)
@Controller('notification')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  findAll(@Req() req: { user: { id: string } }) {
    return this.notificationService.findByUser(req.user.id);
  }

  @Get('unread-count')
  async unreadCount(@Req() req: { user: { id: string } }) {
    const count = await this.notificationService.countUnread(req.user.id);
    return { count };
  }

  @Patch(':id/read')
  markAsRead(@Param('id') id: string, @Req() req: { user: { id: string } }) {
    return this.notificationService.markAsRead(id, req.user.id);
  }

  @Patch('read-all')
  markAllRead(@Req() req: { user: { id: string } }) {
    return this.notificationService.markAllRead(req.user.id);
  }
}
