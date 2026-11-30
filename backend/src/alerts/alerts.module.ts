import { Body, Controller, Delete, Get, Injectable, Logger, Module, NotFoundException, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, MoreThan, MoreThanOrEqual, Repository } from 'typeorm';
import { ArrayMinSize, IsArray, IsBoolean, IsEnum, IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import { AlertChannel, AlertFrequency, Job, JobAlert, JobStatus, Lang, Role } from '../entities';
import { AuthGuard, AuthUser, CurrentUser, Roles } from '../auth/auth.guard';
import { DISTRICTS } from '../common/constants';
import { NotificationsService } from './notifications.service';
import { jobAlertEmail, toEmailJob } from '../emails/templates';

class AlertDto {
  @IsOptional() @IsString() @MaxLength(100) keywords?: string;
  @IsOptional() @IsUUID() categoryId?: string;
  @IsOptional() @IsIn(DISTRICTS as unknown as string[]) district?: string;
  @IsArray() @ArrayMinSize(1) @IsEnum(AlertChannel, { each: true }) channels!: AlertChannel[];
  @IsOptional() @IsEnum(AlertFrequency) frequency?: AlertFrequency;
  @IsOptional() @IsBoolean() active?: boolean;
  @IsOptional() @Matches(/^([01]\d|2[0-3]):(00|30)$/, { message: 'digestTime must be HH:00 or HH:30' }) digestTime?: string;
}

/**
 * How daily digests are timed:
 * - "scheduled": each user picks their time (needs a scheduler that runs every 30 minutes).
 * - "daily": everyone gets the digest once a day at 8 AM Sri Lanka time. Default on Vercel's
 *   Hobby plan, where cron jobs can only run once a day.
 */
/**
 * Alert channels switched on for this site. Email only for now; set ALERT_CHANNELS=EMAIL,SMS,WHATSAPP
 * (with the Notify.lk / WhatsApp keys) to turn the others on. Existing alerts keep their choices but
 * only enabled channels are used.
 */
export const alertChannels = (): AlertChannel[] => {
  const on = (process.env.ALERT_CHANNELS || 'EMAIL')
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter((c): c is AlertChannel => (Object.values(AlertChannel) as string[]).includes(c));
  return on.length ? on : [AlertChannel.EMAIL];
};

/** Drops channels that are switched off; falls back to email so an alert always goes somewhere. */
export const enabledOnly = (channels: AlertChannel[]) => {
  const on = alertChannels();
  const kept = channels.filter((c) => on.includes(c));
  return kept.length ? kept : [AlertChannel.EMAIL];
};

export const digestMode = (): 'scheduled' | 'daily' =>
  (process.env.DIGEST_MODE as 'scheduled' | 'daily') || (process.env.VERCEL ? 'daily' : 'scheduled');

/** Current Sri Lanka time rounded down to the half hour, e.g. "08:30". */
function colomboSlot(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now);
  const h = parts.find((p) => p.type === 'hour')!.value;
  const m = Number(parts.find((p) => p.type === 'minute')!.value);
  return `${h}:${m < 30 ? '00' : '30'}`;
}

const MESSAGES: Record<Lang, { one: (t: string, c: string) => string; many: (n: number) => string }> = {
  EN: { one: (t, c) => `New job: ${t} at ${c}`, many: (n) => `${n} new jobs match your alert` },
  SI: { one: (t, c) => `නව රැකියාව: ${t} - ${c}`, many: (n) => `ඔබේ ඇඟවීමට ගැළපෙන නව රැකියා ${n}ක්` },
  TA: { one: (t, c) => `புதிய வேலை: ${t} - ${c}`, many: (n) => `உங்கள் எச்சரிக்கைக்கு பொருந்தும் ${n} புதிய வேலைகள்` },
};

@Injectable()
export class AlertsService {
  private readonly log = new Logger('Alerts');

  constructor(
    @InjectRepository(JobAlert) private alerts: Repository<JobAlert>,
    @InjectRepository(Job) private jobs: Repository<Job>,
    private notify: NotificationsService,
    private config: ConfigService,
  ) {}

  list(userId: string) {
    return this.alerts.find({ where: { userId }, relations: { category: true }, order: { createdAt: 'DESC' } });
  }

  create(userId: string, dto: AlertDto) {
    return this.alerts.save({ ...dto, channels: enabledOnly(dto.channels), userId });
  }

  async update(userId: string, id: string, dto: Partial<AlertDto>) {
    await this.own(userId, id);
    await this.alerts.update(id, dto.channels ? { ...dto, channels: enabledOnly(dto.channels) } : dto);
    return this.alerts.findOneBy({ id });
  }

  async remove(userId: string, id: string) {
    await this.own(userId, id);
    await this.alerts.delete(id);
    return { ok: true };
  }

  private async own(userId: string, id: string) {
    const a = await this.alerts.findOneBy({ id, userId });
    if (!a) throw new NotFoundException('Alert not found');
    return a;
  }

  matches(job: Job, alert: JobAlert): boolean {
    if (alert.categoryId && alert.categoryId !== job.categoryId) return false;
    if (alert.district && alert.district !== job.district) return false;
    if (alert.keywords) {
      const hay = `${job.title} ${job.description} ${job.company?.name ?? ''}`.toLowerCase();
      const words = alert.keywords.toLowerCase().split(/\s+/).filter(Boolean);
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  }

  /** Called when a job goes live - sends INSTANT alerts. */
  async onJobApproved(jobId: string) {
    const job = await this.jobs.findOne({ where: { id: jobId }, relations: { company: true } });
    if (!job) return;
    const alerts = await this.alerts.find({ where: { active: true, frequency: AlertFrequency.INSTANT }, relations: { user: true, category: true } });
    for (const alert of alerts.filter((a) => this.matches(job, a))) {
      await this.deliver(alert, [job]);
    }
  }

  /** Runs every 30 minutes and sends each daily digest at the time the user picked. */
  @Cron('0,30 * * * *')
  async digestTick() {
    if (digestMode() === 'daily') return colomboSlot() === '08:00' ? this.sendDailyDigest() : 0;
    return this.sendDailyDigest(colomboSlot());
  }

  /** Sends digests for alerts scheduled at `slot` (HH:mm), or all daily alerts when slot is omitted. */
  async sendDailyDigest(slot?: string) {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const jobs = await this.jobs.find({
      where: { status: JobStatus.APPROVED, createdAt: MoreThanOrEqual(since), expiresAt: MoreThan(new Date()) },
      relations: { company: true },
    });
    if (!jobs.length) return 0;
    const alerts = await this.alerts.find({
      where: { active: true, frequency: AlertFrequency.DAILY, ...(slot ? { digestTime: slot } : {}) },
      relations: { user: true, category: true },
    });
    let sent = 0;
    for (const alert of alerts) {
      // Never send the same alert twice in one day (cron retries, overlapping runs)
      if (alert.lastSentAt && Date.now() - alert.lastSentAt.getTime() < 20 * 3_600_000) continue;
      const matched = jobs.filter((j) => this.matches(j, alert));
      if (matched.length) {
        await this.deliver(alert, matched);
        sent++;
      }
    }
    this.log.log(`Daily digest sent to ${sent} alert(s)`);
    return sent;
  }

  /** Remove the featured flag from jobs whose paid period ended. Runs hourly. */
  @Cron('0 * * * *')
  async expireFeatured() {
    await this.jobs.update({ featured: true, featuredUntil: LessThan(new Date()) }, { featured: false });
  }

  private async deliver(alert: JobAlert, jobs: Job[]) {
    const user = alert.user!;
    const site = this.config.get('FRONTEND_URL', 'http://localhost:3000');
    const t = MESSAGES[user.language] ?? MESSAGES.EN;
    const first = jobs[0];
    const company = first.company?.name ?? '';
    const headline = jobs.length === 1 ? t.one(first.title, company) : t.many(jobs.length);
    const params = new URLSearchParams();
    if (alert.keywords) params.set('q', alert.keywords);
    if (alert.district) params.set('district', alert.district);
    const link = jobs.length === 1 ? `${site}/jobs/${first.id}` : `${site}/jobs?${params}`;

    const tasks: Promise<unknown>[] = [];
    const channels = enabledOnly(alert.channels);
    if (channels.includes(AlertChannel.EMAIL)) {
      const label = [alert.keywords, alert.category?.nameEn, alert.district].filter(Boolean).join(' · ') || ({ EN: 'All jobs', SI: 'සියලු රැකියා', TA: 'அனைத்து வேலைகளும்' } as const)[user.language];
      tasks.push(
        this.notify.send(user.email, jobAlertEmail({ lang: user.language, site, name: user.name, alertLabel: label, jobs: jobs.map(toEmailJob), allUrl: `${site}/jobs?${params}` })),
      );
    }
    if (user.phone && channels.includes(AlertChannel.SMS)) {
      tasks.push(this.notify.sendSms(user.phone, `Loons Seek: ${headline} ${link}`));
    }
    if (user.phone && channels.includes(AlertChannel.WHATSAPP)) {
      tasks.push(this.notify.sendWhatsApp(user.phone, [user.name, headline, link]));
    }
    await Promise.all(tasks);
    await this.alerts.update(alert.id, { lastSentAt: new Date() });
  }
}

@UseGuards(AuthGuard)
@Roles(Role.SEEKER)
@Controller('alerts')
export class AlertsController {
  constructor(private alerts: AlertsService) {}

  @Get() list(@CurrentUser() u: AuthUser) {
    return this.alerts.list(u.sub);
  }
  @Post() create(@CurrentUser() u: AuthUser, @Body() dto: AlertDto) {
    return this.alerts.create(u.sub, dto);
  }
  @Patch(':id') update(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: AlertDto) {
    return this.alerts.update(u.sub, id, dto);
  }
  @Delete(':id') remove(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.alerts.remove(u.sub, id);
  }
}

@Module({
  controllers: [AlertsController],
  providers: [AlertsService, NotificationsService],
  exports: [AlertsService, NotificationsService],
})
export class AlertsModule {}
