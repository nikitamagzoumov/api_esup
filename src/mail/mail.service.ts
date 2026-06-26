import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST || 'localhost',
      port: parseInt(process.env.MAIL_PORT || '1025'),
      secure: false,
      auth: process.env.MAIL_USER
        ? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
        : undefined,
    });
  }

  async sendNotification(to: string, subject: string, text: string): Promise<void> {
    const recipient = process.env.MAIL_REDIRECT_TO || to;
    try {
      await this.transporter.sendMail({
        from: process.env.MAIL_FROM || '"Esup Stages" <noreply@esup-stages.fr>',
        to: recipient,
        subject,
        text,
      });
      if (process.env.MAIL_REDIRECT_TO) {
        this.logger.log(`[DEV] Email redirigé vers ${recipient} (destinataire réel : ${to})`);
      }
    } catch (error) {
      this.logger.warn(`Échec envoi email à ${recipient}: ${(error as Error).message}`);
    }
  }
}
