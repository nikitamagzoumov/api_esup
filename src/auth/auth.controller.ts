import { Controller, Get, Post, Query, Res } from '@nestjs/common';
import { AuthService } from './auth.service';
import type { Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('logout')
  logout(@Res() res: Response) {
    res.clearCookie('access_token');
    res.status(200).json({ ok: true });
  }

  @Get('cas/callback')
  async casCallback(
    @Query('ticket') ticket: string,
    @Res() res: Response,
  ) {
    const token = await this.authService.casCallback(ticket);

    res.cookie('access_token', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });

    const frontendUrl = process.env.FRONTEND_URL || 'https://esup-stages.vercel.app';
    res.redirect(`${frontendUrl}/auth/callback?token=${token}`);
  }
}