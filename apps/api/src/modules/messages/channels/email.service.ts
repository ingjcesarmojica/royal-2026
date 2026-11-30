import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { requestJson } from './http.util';

export interface EmailAttachment {
  filename: string;
  content: string; // base64
  contentType?: string;
}

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: EmailAttachment[];
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private config: ConfigService) {
    const provider = this.config.get('EMAIL_PROVIDER', 'smtp');
    if (provider !== 'resend') {
      const port = Number(this.config.get('SMTP_PORT', 1025));
      // secure=true para SSL directo (puerto 465); false para STARTTLS (587/26) o MailHog (1025)
      const secure = this.config.get('SMTP_SECURE', String(port === 465));
      const user = this.config.get('SMTP_USER');
      const pass = this.config.get('SMTP_PASS');
      this.transporter = nodemailer.createTransport({
        host: this.config.get('SMTP_HOST', 'localhost'),
        port,
        secure,
        // Autenticación opcional: MailHog en dev no la requiere; HostGator/cPanel sí.
        ...(user ? { auth: { user, pass } } : {}),
      });
    }
  }

  get provider(): string {
    return this.config.get('EMAIL_PROVIDER', 'smtp');
  }

  async send(input: SendEmailInput): Promise<any> {
    const from = this.config.get('EMAIL_FROM', 'Royal CRM <noreply@localhost>');

    if (this.provider === 'resend') {
      const apiKey = this.config.get('RESEND_API_KEY');
      if (!apiKey) {
        throw new Error('EMAIL_PROVIDER=resend pero falta RESEND_API_KEY en .env');
      }
      const res = await requestJson('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: {
          from,
          to: [input.to],
          subject: input.subject,
          text: input.text,
          html: input.html || `<p>${input.text.replace(/\n/g, '<br/>')}</p>`,
          ...(input.attachments && input.attachments.length
            ? {
                attachments: input.attachments.map((a) => ({
                  filename: a.filename,
                  content: a.content,
                })),
              }
            : {}),
        },
      });
      if (res.status >= 400) {
        const detail = typeof res.body === 'string' ? res.body : JSON.stringify(res.body);
        throw new Error(`Resend API ${res.status}: ${detail}`);
      }
      return res.body;
    }

    if (!this.transporter) {
      throw new Error('Servidor SMTP no configurado: defina SMTP_HOST y SMTP_PORT en .env');
    }

    const info = await this.transporter.sendMail({
      from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html || `<p>${input.text.replace(/\n/g, '<br/>')}</p>`,
      attachments: (input.attachments || []).map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.content, 'base64'),
        contentType: a.contentType || 'application/octet-stream',
      })),
    });

    if (this.provider === 'smtp') {
      this.logger.log(`Email enviado vía SMTP (${this.config.get('SMTP_HOST', 'localhost')}): ${info.messageId}`);
    }

    return { messageId: info.messageId };
  }
}
