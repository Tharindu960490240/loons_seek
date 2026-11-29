import { Body, Controller, Get, Module, NotFoundException, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { Application, Company, Job, JobStatus, Payment, PaymentStatus, Role, User } from '../entities';
import { AuthGuard, Roles } from '../auth/auth.guard';
import { AlertsModule, AlertsService } from '../alerts/alerts.module';
import { NotificationsService } from '../alerts/notifications.service';
import { ConfigService } from '@nestjs/config';
import { jobApprovedEmail, jobRejectedEmail, toEmailJob } from '../emails/templates';

class RejectDto {
  @IsOptional() @IsString() @MaxLength(500) reason?: string;
}
class ListDto {
  @IsOptional() @IsEnum(JobStatus) status?: JobStatus;
}

@UseGuards(AuthGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private db: DataSource, private alerts: AlertsService, private notify: NotificationsService, private config: ConfigService) {}

  /** Tell the employer their job was approved or needs changes. */
  private async emailEmployer(jobId: string, approved: boolean) {
    const job = await this.jobs.findOne({ where: { id: jobId }, relations: { company: { owner: true } } });
    const owner = job?.company?.owner;
    if (!job || !owner) return;
    const site = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
    const email = approved
      ? jobApprovedEmail({ lang: owner.language, site, name: owner.name, job: toEmailJob(job), days: Number(this.config.get('FEATURED_JOB_DAYS', 30)) })
      : jobRejectedEmail({ lang: owner.language, site, name: owner.name, job: toEmailJob(job), reason: job.rejectReason });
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
  list(@Query() q: ListDto) {
    return this.jobs.find({
      where: { status: q.status ?? JobStatus.PENDING },
      relations: { company: true, category: true },
      order: { createdAt: 'ASC' },
      take: 100,
    });
  }

  @Post('jobs/:id/approve')
  async approve(@Param('id', ParseUUIDPipe) id: string) {
    await this.jobs.update(id, { status: JobStatus.APPROVED, rejectReason: null });
    // Send instant job alerts in the background
    this.alerts.onJobApproved(id).catch(() => undefined);
    this.emailEmployer(id, true).catch(() => undefined);
    return this.jobs.findOneBy({ id });
  }

  @Post('jobs/:id/reject')
  async reject(@Param('id', ParseUUIDPipe) id: string, @Body() dto: RejectDto) {
    await this.jobs.update(id, { status: JobStatus.REJECTED, rejectReason: dto.reason ?? null });
    this.emailEmployer(id, false).catch(() => undefined);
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

  /** Manually trigger the daily alert digest (handy for testing). */
  @Post('alerts/run-digest')
  async runDigest() {
    return { sent: await this.alerts.sendDailyDigest() };
  }
}

@Module({ imports: [AlertsModule], controllers: [AdminController] })
export class AdminModule {}
