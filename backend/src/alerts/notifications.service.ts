import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Email } from '../emails/templates';

/**
 * Sends messages over SMS (Notify.lk), WhatsApp (Meta Cloud API) and email (SMTP).
 * Any channel without credentials falls back to logging, so the app runs fine in development.
 */
@Injectable()
export class NotificationsService {
  private readonly log = new Logger('Notifications');
  private mailer?: nodemailer.Transporter;

  constructor(private config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    if (host) {
      this.mailer = nodemailer.createTransport({
        host,
        port: Number(config.get('SMTP_PORT', 587)),
        auth: { user: config.get('SMTP_USER'), pass: config.get('SMTP_PASS') },
      });
    }
  }

  async sendSms(to: string, message: string) {
    const userId = this.config.get<string>('NOTIFYLK_USER_ID');
    const apiKey = this.config.get<string>('NOTIFYLK_API_KEY');
    if (!userId || !apiKey) {
      this.log.log(`[SMS dev] to ${to}: ${message}`);
      return;
    }
    const params = new URLSearchParams({
      user_id: userId,
      api_key: apiKey,
      sender_id: this.config.get('NOTIFYLK_SENDER_ID', 'NotifyDEMO'),
      to,
      message: message.slice(0, 600),
    });
    try {
      const res = await fetch(`https://app.notify.lk/api/v1/send?${params}`);
      if (!res.ok) this.log.warn(`SMS failed (${res.status}) to ${to}`);
    } catch (e) {
      this.log.warn(`SMS error to ${to}: ${(e as Error).message}`);
    }
  }

  /** Business-initiated WhatsApp messages must use an approved template. */
  async sendWhatsApp(to: string, params: string[]) {
    const token = this.config.get<string>('WHATSAPP_TOKEN');
    const phoneId = this.config.get<string>('WHATSAPP_PHONE_NUMBER_ID');
    if (!token || !phoneId) {
      this.log.log(`[WhatsApp dev] to ${to}: ${params.join(' | ')}`);
      return;
    }
    try {
      const res = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'template',
          template: {
            name: this.config.get('WHATSAPP_TEMPLATE', 'job_alert'),
            language: { code: 'en' },
            components: [{ type: 'body', parameters: params.map((text) => ({ type: 'text', text })) }],
          },
        }),
      });
      if (!res.ok) this.log.warn(`WhatsApp failed (${res.status}) to ${to}`);
    } catch (e) {
      this.log.warn(`WhatsApp error to ${to}: ${(e as Error).message}`);
    }
  }

  /** Send a templated email (see src/emails/templates.ts). */
  async send(to: string, email: Email) {
    return this.sendEmail(to, email.subject, email.html, email.text, email.icalEvent, email.attachments);
  }

  async sendEmail(to: string, subject: string, html: string, text?: string, icalEvent?: Email['icalEvent'], attachments?: Email['attachments']) {
    if (!this.mailer) {
      const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
      this.log.log(`[Email dev] to ${to}: ${subject}${icalEvent ? ' [+ calendar invite]' : ''}${links.length ? `  links: ${[...new Set(links)].filter((l) => !l.includes('/jobs?') || true).slice(0, 3).join(' ')}` : ''}`);
      return;
    }
    try {
      await this.mailer.sendMail({ from: this.config.get('MAIL_FROM'), to, subject, html, text, attachments, ...(icalEvent ? { icalEvent } : {}) });
    } catch (e) {
      this.log.warn(`Email error to ${to}: ${(e as Error).message}`);
    }
  }
}
