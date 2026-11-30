import { Injectable, Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron } from '@nestjs/schedule';
import { Between, DataSource, LessThan, MoreThan, MoreThanOrEqual } from 'typeorm';
import { Application, Company, Job, JobStatus, Lang, Payment, PaymentStatus, Role, User } from '../entities';
import { AlertsModule } from '../alerts/alerts.module';
import { NotificationsService } from '../alerts/notifications.service';
import { adminDailyReportEmail, adminPendingJobEmail, toEmailJob, type DailyReport, type PendingReason } from '../emails/templates';

type Recipient = { email: string; name: string; lang: Lang };
const HOUR = 3_600_000;

/**
 * Emails for admins:
 *  - "A job is waiting for your approval" the moment an unverified company's job enters the review queue.
 *  - A daily report at 8:00 AM Sri Lanka time.
 *
 * Recipients are every active ADMIN account, plus any addresses in ADMIN_EMAILS (comma-separated).
 * Turn either email off with ADMIN_PENDING_EMAILS=false or ADMIN_DAILY_REPORT=false.
 */
@Injectable()
export class AdminReportsService {
  private readonly log = new Logger('AdminReports');
  constructor(private db: DataSource, private notify: NotificationsService, private config: ConfigService) {}

  private get site() {
    return this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
  }

  private enabled(key: string) {
    return String(this.config.get(key, 'true')).toLowerCase() !== 'false';
  }

  async recipients(): Promise<Recipient[]> {
    const admins = await this.db.getRepository(User).find({ where: { role: Role.ADMIN, isActive: true }, select: { email: true, name: true, language: true } });
    const list: Recipient[] = admins.map((a) => ({ email: a.email.toLowerCase(), name: a.name, lang: a.language }));
    const extra = String(this.config.get('ADMIN_EMAILS', ''))
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    for (const email of extra) if (!list.some((r) => r.email === email)) list.push({ email, name: 'Admin', lang: Lang.EN });
    return list;
  }

  /** Call after a job's status becomes PENDING. Never throws: a mail problem must not break posting a job. */
  async jobNeedsReview(jobId: string, reason: PendingReason) {
    if (!this.enabled('ADMIN_PENDING_EMAILS')) return;
    try {
      const jobs = this.db.getRepository(Job);
      const job = await jobs.findOne({ where: { id: jobId }, relations: { company: { owner: true }, category: true } });
      if (!job || job.status !== JobStatus.PENDING) return;
      const [to, queue] = await Promise.all([this.recipients(), jobs.count({ where: { status: JobStatus.PENDING } })]);
      const owner = job.company?.owner;
      await Promise.all(
        to.map((r) => {
          const category = job.category ? (r.lang === Lang.SI ? job.category.nameSi : r.lang === Lang.TA ? job.category.nameTa : job.category.nameEn) : null;
          return this.notify.send(
            r.email,
            adminPendingJobEmail({
              lang: r.lang, site: this.site, name: r.name, job: toEmailJob(job), reason, category, queue,
              postedBy: { name: owner?.name ?? job.company?.name ?? '', email: owner?.email ?? '' },
            }),
          );
        }),
      );
    } catch (e) {
      this.log.error(`Pending-job email failed for ${jobId}: ${(e as Error).message}`);
    }
  }

  /** Numbers for the last 24 hours (or any window). */
  async buildReport(now = new Date()): Promise<DailyReport> {
    const since = new Date(now.getTime() - 24 * HOUR);
    const soon = new Date(now.getTime() + 3 * 24 * HOUR);
    const jobs = this.db.getRepository(Job);
    const payments = this.db.getRepository(Payment);
    const [seekers, employers, posted, applications, approved, rejected, paid, failedPayments, pending, oldest, liveJobs, expiringSoon, unverifiedCompanies] = await Promise.all([
      this.db.getRepository(User).count({ where: { role: Role.SEEKER, createdAt: MoreThanOrEqual(since) } }),
      this.db.getRepository(Company).count({ where: { createdAt: MoreThanOrEqual(since) } }),
      jobs.count({ where: { createdAt: MoreThanOrEqual(since) } }),
      this.db.getRepository(Application).count({ where: { createdAt: MoreThanOrEqual(since) } }),
      jobs.count({ where: { status: JobStatus.APPROVED, reviewedAt: MoreThanOrEqual(since) } }),
      jobs.count({ where: { status: JobStatus.REJECTED, reviewedAt: MoreThanOrEqual(since) } }),
      payments.find({ where: { status: PaymentStatus.PAID, updatedAt: MoreThanOrEqual(since) }, select: { amount: true } }),
      payments.count({ where: { status: PaymentStatus.FAILED, updatedAt: MoreThanOrEqual(since) } }),
      jobs.count({ where: { status: JobStatus.PENDING } }),
      jobs.findOne({ where: { status: JobStatus.PENDING }, order: { createdAt: 'ASC' }, select: { id: true, createdAt: true, updatedAt: true } }),
      jobs.count({ where: { status: JobStatus.APPROVED, expiresAt: MoreThan(now) } }),
      jobs.count({ where: { status: JobStatus.APPROVED, expiresAt: Between(now, soon) } }),
      this.db.getRepository(Company).count({ where: { verified: false } }),
    ]);
    return {
      seekers, employers, jobs: posted, applications, approved, rejected,
      payments: paid.length, revenue: paid.reduce((s, p) => s + Number(p.amount), 0),
      pending, oldestPendingHours: oldest ? Math.floor((now.getTime() - oldest.createdAt.getTime()) / HOUR) : null,
      failedPayments, liveJobs, expiringSoon, unverifiedCompanies,
    };
  }

  /** Sends the report to every admin. Returns how many emails went out. */
  async sendDailyReport(opts: { force?: boolean; only?: string } = {}) {
    if (!opts.force && !this.enabled('ADMIN_DAILY_REPORT')) return 0;
    const now = new Date();
    const [r, all] = await Promise.all([this.buildReport(now), this.recipients()]);
    const to = opts.only ? all.filter((x) => x.email === opts.only!.toLowerCase()) : all;
    await Promise.all(to.map((x) => this.notify.send(x.email, adminDailyReportEmail({ lang: x.lang, site: this.site, name: x.name, date: now, r }))));
    this.log.log(`Daily report sent to ${to.length} admin(s)`);
    return to.length;
  }

  /** Always-on servers: 8:00 AM Sri Lanka time. On Vercel, /api/cron/run calls sendDailyReport instead. */
  @Cron('0 8 * * *', { timeZone: 'Asia/Colombo' })
  async scheduledReport() {
    await this.sendDailyReport().catch((e) => this.log.error(`Daily report failed: ${(e as Error).message}`));
  }
}

@Module({ imports: [AlertsModule], providers: [AdminReportsService], exports: [AdminReportsService] })
export class AdminReportsModule {}
