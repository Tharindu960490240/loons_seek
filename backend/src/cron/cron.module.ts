import { Controller, Get, Headers, Module, UnauthorizedException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { timingSafeEqual } from 'crypto';
import { AlertsModule, AlertsService, digestMode } from '../alerts/alerts.module';

/**
 * Scheduled work for serverless hosting (Vercel Cron). Vercel calls these URLs on the
 * schedule in vercel.json and sends `Authorization: Bearer <CRON_SECRET>`.
 * Locally (or on any always-on server) the same work runs in-process via @nestjs/schedule.
 */
@SkipThrottle()
@Controller('cron')
export class CronController {
  constructor(private alerts: AlertsService) {}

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
    return { ok: true, mode: digestMode(), digestsSent: sent };
  }
}

@Module({ imports: [AlertsModule], controllers: [CronController] })
export class CronModule {}
