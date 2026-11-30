import { Controller, Get, Headers, Module, UnauthorizedException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { timingSafeEqual } from 'crypto';
import { AlertsModule, AlertsService, digestMode } from '../alerts/alerts.module';
import { AdminReportsModule, AdminReportsService } from '../admin/admin-reports.service';

/**
 * Scheduled work for serverless hosting (Vercel Cron). Vercel calls these URLs on the
 * schedule in vercel.json and sends `Authorization: Bearer <CRON_SECRET>`.
 * Locally (or on any always-on server) the same work runs in-process via @nestjs/schedule.
 */
@SkipThrottle()
@Controller('cron')
export class CronController {
  constructor(private alerts: AlertsService, private reports: AdminReportsService) {}

  private check(auth?: string) {
    const secret = process.env.CRON_SECRET;
    const expected = Buffer.from(`Bearer ${secret ?? ''}`);
    const given = Buffer.from(auth ?? '');
    if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
      throw new UnauthorizedException();
    }
  }

  /** Expire featured jobs + send daily job-alert digests. */
  @Get('run')
  async run(@Headers('authorization') auth?: string) {
    this.check(auth);
    await this.alerts.expireFeatured();
    const sent = digestMode() === 'scheduled' ? await this.alerts.digestTick() : await this.alerts.sendDailyDigest();
    // Vercel runs this once a day at 8:00 AM Sri Lanka time (vercel.json), which is when admins get their report.
    // Always-on servers send it from AdminReportsService's own schedule instead, so skip it there to avoid doubles.
    const adminReportsSent = process.env.VERCEL ? await this.reports.sendDailyReport() : 0;
    return { ok: true, mode: digestMode(), digestsSent: sent, adminReportsSent };
  }
}

@Module({ imports: [AlertsModule, AdminReportsModule], controllers: [CronController] })
export class CronModule {}
