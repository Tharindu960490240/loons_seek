import {
  BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException,
  Param, ParseUUIDPipe, Patch, Post, Res, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import type { Response } from 'express';
import { resolve } from 'path';
import { existsSync } from 'fs';
import { Application, ApplicationStatus, Job, JobStatus, Role, SeekerProfile } from '../entities';
import { AuthGuard, AuthUser, CurrentUser, Roles } from '../auth/auth.guard';
import { cvUploadOptions, fileUrl, UPLOAD_DIR } from '../common/upload';
import { NotificationsService } from '../alerts/notifications.service';
import { AlertsModule } from '../alerts/alerts.module';
import { ConfigService } from '@nestjs/config';
import { applicationSentEmail, interviewEmail, newApplicantEmail, statusEmail, toEmailJob } from '../emails/templates';

class ApplyDto {
  @IsOptional() @IsString() @MaxLength(5000) coverLetter?: string;
}

class StatusDto {
  @IsEnum(ApplicationStatus) status!: ApplicationStatus;
}

class InterviewDto {
  @IsDateString() interviewAt!: string;
  @IsOptional() @IsString() @MaxLength(200) location?: string;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
}

const fmtColombo = (d: Date) =>
  new Intl.DateTimeFormat('en-LK', { timeZone: 'Asia/Colombo', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(d);

/** Stream a stored CV file. CVs are never exposed as public static URLs. */
export function sendCv(res: Response, cvUrl: string, name?: string | null) {
  const root = resolve(UPLOAD_DIR);
  const path = resolve(root, cvUrl.replace(/^\/uploads\//, ''));
  if (!path.startsWith(root) || !existsSync(path)) throw new NotFoundException('CV file not found');
  res.download(path, name ?? 'cv' + path.slice(path.lastIndexOf('.')));
}

const STATUS_TEXT: Partial<Record<ApplicationStatus, string>> = {
  SHORTLISTED: 'Good news! You have been shortlisted',
  REJECTED: 'Update on your application',
  HIRED: 'Congratulations! You got the job',
};

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application) private apps: Repository<Application>,
    @InjectRepository(Job) private jobs: Repository<Job>,
    @InjectRepository(SeekerProfile) private profiles: Repository<SeekerProfile>,
    private notify: NotificationsService,
    private config: ConfigService,
  ) {}

  private get site() {
    return this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
  }

  /** Confirmation to the candidate + "new applicant" to the employer, sent in the background. */
  private async notifyApplied(applicationId: string) {
    const app = await this.apps.findOne({ where: { id: applicationId }, relations: { user: { profile: true }, job: { company: { owner: true } } } });
    if (!app) return;
    const job = toEmailJob(app.job!);
    const user = app.user!;
    const owner = app.job!.company!.owner!;
    await this.notify.send(user.email, applicationSentEmail({ lang: user.language, site: this.site, name: user.name, job }));
    await this.notify.send(
      owner.email,
      newApplicantEmail({
        lang: owner.language, site: this.site, employerName: owner.name, job, jobId: app.jobId,
        applicant: { name: user.name, headline: user.profile?.headline, district: user.profile?.district, experience: user.profile?.experience, skills: user.profile?.skills },
      }),
    );
  }

  async apply(userId: string, jobId: string, dto: ApplyDto, file?: Express.Multer.File) {
    const job = await this.jobs.findOneBy({ id: jobId });
    if (!job || job.status !== JobStatus.APPROVED || job.expiresAt < new Date()) {
      throw new BadRequestException('This job is no longer accepting applications');
    }
    if (await this.apps.exists({ where: { jobId, userId } })) {
      throw new BadRequestException('You have already applied for this job');
    }
    let cvUrl: string | null = null;
    let cvName: string | null = null;
    if (file) {
      cvUrl = fileUrl('cvs', file.filename);
      cvName = file.originalname;
    } else {
      const profile = await this.profiles.findOneBy({ userId });
      cvUrl = profile?.cvUrl ?? null;
      cvName = profile?.cvName ?? null;
    }
    if (!cvUrl) throw new BadRequestException('Please attach your CV');
    const saved = await this.apps.save({ jobId, userId, coverLetter: dto.coverLetter ?? null, cvUrl, cvName });
    this.notifyApplied(saved.id).catch(() => undefined);
    return saved;
  }

  mine(userId: string) {
    return this.apps.find({
      where: { userId },
      relations: { job: { company: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async forJob(userId: string, jobId: string) {
    const job = await this.jobs.findOne({ where: { id: jobId }, relations: { company: true } });
    if (!job) throw new NotFoundException('Job not found');
    if (job.company!.ownerId !== userId) throw new ForbiddenException();
    const applications = await this.apps.find({
      where: { jobId },
      relations: { user: { profile: true } },
      order: { createdAt: 'DESC' },
    });
    return { job: { id: job.id, title: job.title, status: job.status }, applications };
  }

  private async ownedApplication(userId: string, id: string) {
    const app = await this.apps.findOne({ where: { id }, relations: { job: { company: true }, user: true } });
    if (!app) throw new NotFoundException('Application not found');
    if (app.job!.company!.ownerId !== userId) throw new ForbiddenException();
    return app;
  }

  async setStatus(userId: string, id: string, status: ApplicationStatus) {
    const app = await this.ownedApplication(userId, id);
    await this.apps.update(id, { status });
    const text = STATUS_TEXT[status];
    if (text && app.status !== status) {
      const msg = `${text}: ${app.job!.title} at ${app.job!.company!.name}.`;
      await this.notify.send(app.user!.email, statusEmail({ lang: app.user!.language, site: this.site, name: app.user!.name, status: status as 'SHORTLISTED' | 'HIRED' | 'REJECTED', job: toEmailJob(app.job!) }));
      if (app.user!.phone) await this.notify.sendSms(app.user!.phone, `Rassa.lk: ${msg}`);
    }
    return { ...app, status, job: undefined, user: undefined };
  }

  /** Schedule (or reschedule) an interview; shortlists the candidate and notifies them on every channel. */
  async scheduleInterview(userId: string, id: string, dto: InterviewDto) {
    const app = await this.ownedApplication(userId, id);
    const when = new Date(dto.interviewAt);
    if (isNaN(when.getTime()) || when.getTime() < Date.now() - 60_000) throw new BadRequestException('Interview time must be in the future');
    const status = app.status === ApplicationStatus.HIRED ? app.status : ApplicationStatus.SHORTLISTED;
    await this.apps.update(id, { interviewAt: when, interviewLocation: dto.location ?? null, interviewNote: dto.note ?? null, status });

    const user = app.user!;
    const msg = `Interview for ${app.job!.title} at ${app.job!.company!.name}: ${fmtColombo(when)}${dto.location ? `, ${dto.location}` : ''}.`;
    await this.notify.send(
      user.email,
      interviewEmail({
        lang: user.language, site: this.site, name: user.name, job: toEmailJob(app.job!), when, location: dto.location, note: dto.note,
        applicationId: app.id, organizerEmail: 'interviews@rassa.lk',
      }),
    );
    if (user.phone) {
      await this.notify.sendSms(user.phone, `Rassa.lk: ${msg}`);
      await this.notify.sendWhatsApp(user.phone, [user.name, msg, dto.note ?? '']);
    }
    return { id, status, interviewAt: when, interviewLocation: dto.location ?? null, interviewNote: dto.note ?? null };
  }

  async cancelInterview(userId: string, id: string) {
    await this.ownedApplication(userId, id);
    await this.apps.update(id, { interviewAt: null, interviewLocation: null, interviewNote: null });
    return { ok: true };
  }

  async cvFor(userId: string, id: string) {
    const app = await this.ownedApplication(userId, id);
    if (app.status === ApplicationStatus.SUBMITTED) await this.apps.update(id, { status: ApplicationStatus.VIEWED });
    return app;
  }
}

@UseGuards(AuthGuard)
@Controller('applications')
export class ApplicationsController {
  constructor(private apps: ApplicationsService) {}

  @Roles(Role.SEEKER)
  @Get('mine')
  mine(@CurrentUser() u: AuthUser) {
    return this.apps.mine(u.sub);
  }

  @Roles(Role.SEEKER)
  @Post(':jobId')
  @UseInterceptors(FileInterceptor('cv', cvUploadOptions))
  apply(@CurrentUser() u: AuthUser, @Param('jobId', ParseUUIDPipe) jobId: string, @Body() dto: ApplyDto, @UploadedFile() file?: Express.Multer.File) {
    return this.apps.apply(u.sub, jobId, dto, file);
  }

  @Roles(Role.EMPLOYER)
  @Get('job/:jobId')
  forJob(@CurrentUser() u: AuthUser, @Param('jobId', ParseUUIDPipe) jobId: string) {
    return this.apps.forJob(u.sub, jobId);
  }

  @Roles(Role.EMPLOYER)
  @Patch(':id/status')
  setStatus(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: StatusDto) {
    return this.apps.setStatus(u.sub, id, dto.status);
  }

  @Roles(Role.EMPLOYER)
  @Post(':id/interview')
  interview(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: InterviewDto) {
    return this.apps.scheduleInterview(u.sub, id, dto);
  }

  @Roles(Role.EMPLOYER)
  @Post(':id/interview/cancel')
  cancelInterview(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.apps.cancelInterview(u.sub, id);
  }

  @Roles(Role.EMPLOYER)
  @Get(':id/cv')
  async cv(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const app = await this.apps.cvFor(u.sub, id);
    sendCv(res, app.cvUrl, app.cvName);
  }
}

@Module({ imports: [AlertsModule], controllers: [ApplicationsController], providers: [ApplicationsService] })
export class ApplicationsModule {}
