import { Body, Controller, Get, Module, NotFoundException, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { Application, Company, Job, JobStatus, Payment, PaymentStatus, Role, User } from '../entities';
import { AuthGuard, AuthUser, CurrentUser, Roles } from '../auth/auth.guard';
import { AlertsModule, AlertsService } from '../alerts/alerts.module';
import { NotificationsService } from '../alerts/notifications.service';
import { ConfigService } from '@nestjs/config';
import { jobApprovedEmail, jobRejectedEmail, toEmailJob } from '../emails/templates';
import { AdminReportsModule, AdminReportsService } from './admin-reports.service';

class RejectDto {
  /** Required: the employer is emailed this so they know what to fix. */
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : ''))
  @IsString()
  @MinLength(5, { message: 'Please give a reason for rejecting this job (at least 5 characters)' })
  @MaxLength(500)
  reason = ''; // default so a missing field gives one clear message
}
const STATUSES = Object.values(JobStatus);
class ListDto {
  /** A job status, or ALL. Defaults to PENDING (the review queue). */
  @IsOptional() @IsIn([...STATUSES, 'ALL']) status?: JobStatus | 'ALL';
  /** Matches job title, company name or district. */
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize?: number;
}

@UseGuards(AuthGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private db: DataSource, private alerts: AlertsService, private notify: NotificationsService, private config: ConfigService, private reports: AdminReportsService) {}

  /** Tell the employer their job was approved or needs changes. */
  private async emailEmployer(jobId: string, approved: boolean, takenDown = false) {
    const job = await this.jobs.findOne({ where: { id: jobId }, relations: { company: { owner: true } } });
    const owner = job?.company?.owner;
    if (!job || !owner) return;
    const site = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const email = approved
      ? jobApprovedEmail({ lang: owner.language, site, name: owner.name, job: toEmailJob(job), days: Number(this.config.get('FEATURED_JOB_DAYS', 30)) })
      : jobRejectedEmail({ lang: owner.language, site, name: owner.name, job: toEmailJob(job), reason: job.rejectReason, takenDown });
    await this.notify.send(owner.email, email);
  }

  private get jobs() {
    return this.db.getRepository(Job);
  }

  @Get('stats')
  async stats() {
    const [users, employers, jobs, pending, applications, revenue] = await Promise.all([
      this.db.getRepository(User).count({ where: { role: Role.SEEKER } }),
      this.db.getRepository(Company).count(),
      this.jobs.count({ where: { status: JobStatus.APPROVED } }),
      this.jobs.count({ where: { status: JobStatus.PENDING } }),
      this.db.getRepository(Application).count(),
      this.db.getRepository(Payment).sum('amount', { status: PaymentStatus.PAID }),
    ]);
    return { users, employers, jobs, pending, applications, revenue: Number(revenue ?? 0) };
  }

  @Get('jobs')
  async list(@Query() q: ListDto) {
    const status = q.status ?? JobStatus.PENDING;
    const page = q.page ?? 1;
    const pageSize = q.pageSize ?? 10;
    const term = q.q?.trim();

    // Same search applied to the list and to the per-status counts, so the filter chips match the results
    const base = () => {
      const qb = this.jobs.createQueryBuilder('j').leftJoin('j.company', 'company');
      if (term) {
        const like = `%${term.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
        qb.andWhere('(j.title ILIKE :like OR company.name ILIKE :like OR j.district ILIKE :like)', { like });
      }
      return qb;
    };

    const listQb = base().addSelect('company').leftJoinAndSelect('j.category', 'category');
    if (status !== 'ALL') listQb.andWhere('j.status = :status', { status });
    // The review queue is first-come-first-served; everything else shows the most recently changed first
    if (status === JobStatus.PENDING) listQb.orderBy('j.createdAt', 'ASC');
    else listQb.orderBy('j.updatedAt', 'DESC');
    listQb.skip((page - 1) * pageSize).take(pageSize);

    const [[items, total], rows] = await Promise.all([
      listQb.getManyAndCount(),
      base().select('j.status', 'status').addSelect('COUNT(*)::int', 'n').groupBy('j.status').getRawMany<{ status: JobStatus; n: number }>(),
    ]);
    const counts = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<JobStatus, number>;
    for (const r of rows) counts[r.status] = Number(r.n);
    const all = STATUSES.reduce((sum, s) => sum + counts[s], 0);

    return { items, total, page, pageSize, counts: { ...counts, ALL: all } };
  }

  @Post('jobs/:id/approve')
  async approve(@Param('id', ParseUUIDPipe) id: string) {
    await this.jobs.update(id, { status: JobStatus.APPROVED, rejectReason: null, reviewedAt: new Date() });
    // Send instant job alerts in the background
    this.alerts.onJobApproved(id).catch(() => undefined);
    this.emailEmployer(id, true).catch(() => undefined);
    return this.jobs.findOneBy({ id });
  }

  @Post('jobs/:id/reject')
  async reject(@Param('id', ParseUUIDPipe) id: string, @Body() dto: RejectDto) {
    const before = await this.jobs.findOne({ where: { id }, select: { id: true, status: true } });
    if (!before) throw new NotFoundException('Job not found');
    await this.jobs.update(id, { status: JobStatus.REJECTED, rejectReason: dto.reason, reviewedAt: new Date() });
    // A job that was already live gets a "taken down" email rather than "needs changes"
    this.emailEmployer(id, false, before.status === JobStatus.APPROVED).catch(() => undefined);
    return this.jobs.findOneBy({ id });
  }

  @Get('companies')
  companies() {
    return this.db
      .getRepository(Company)
      .createQueryBuilder('c')
      .leftJoinAndSelect('c.owner', 'owner')
      .loadRelationCountAndMap('c.jobCount', 'c.jobs')
      .orderBy('c.createdAt', 'DESC')
      .take(200)
      .getMany();
  }

  @Post('companies/:id/verify')
  async verify(@Param('id', ParseUUIDPipe) id: string) {
    const repo = this.db.getRepository(Company);
    const c = await repo.findOneBy({ id });
    if (!c) throw new NotFoundException();
    await repo.update(id, { verified: !c.verified });
    return { ...c, verified: !c.verified };
  }

  /** Today's numbers, for a quick look without waiting for the email. */
  @Get('report')
  report() {
    return this.reports.buildReport();
  }

  /** Email the daily report to yourself now (to check it looks right). */
  @Post('report/send')
  async sendReport(@CurrentUser() u: AuthUser) {
    return { sent: await this.reports.sendDailyReport({ force: true, only: u.email }) };
  }

  /** Manually trigger the daily alert digest (handy for testing). */
  @Post('alerts/run-digest')
  async runDigest() {
    return { sent: await this.alerts.sendDailyDigest() };
  }
}

@Module({ imports: [AlertsModule, AdminReportsModule], controllers: [AdminController] })
export class AdminModule {}
