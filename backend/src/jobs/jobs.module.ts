import {
  BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException,
  Param, ParseUUIDPipe, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, MoreThan, Not, Repository } from 'typeorm';
import { Type } from 'class-transformer';
import { IsBoolean, IsDateString, IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Application, Company, Job, JobStatus, JobType, Role, SavedJob, WorkMode } from '../entities';
import { AuthGuard, AuthUser, CurrentUser, OptionalAuthGuard, Roles } from '../auth/auth.guard';
import { DISTRICTS, JOB_DEFAULT_DAYS } from '../common/constants';
import { AlertsModule, AlertsService } from '../alerts/alerts.module';
import { AdminReportsModule, AdminReportsService } from '../admin/admin-reports.service';

export class JobDto {
  @IsString() @MinLength(3) @MaxLength(120) title!: string;
  @IsString() @MinLength(30) @MaxLength(20000) description!: string;
  @IsOptional() @IsString() @MaxLength(10000) requirements?: string;
  @IsUUID() categoryId!: string;
  @IsIn(DISTRICTS as unknown as string[]) district!: string;
  @IsOptional() @IsString() @MaxLength(60) city?: string;
  @IsEnum(JobType) type!: JobType;
  @IsEnum(WorkMode) workMode!: WorkMode;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) salaryMin?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) salaryMax?: number;
  @IsOptional() @IsBoolean() showSalary?: boolean;
  @IsOptional() @Type(() => Number) @IsInt() @Min(7) @Max(60) daysOpen?: number;
  /** Last day to apply (YYYY-MM-DD). Takes priority over daysOpen. */
  @IsOptional() @IsDateString() closingDate?: string;
}

/** Turns closingDate / daysOpen into an expiry timestamp (end of day, Sri Lanka time). */
function resolveExpiry(dto: { closingDate?: string; daysOpen?: number }, fallbackDays?: number): Date | undefined {
  if (dto.closingDate) {
    const d = new Date(`${dto.closingDate.slice(0, 10)}T23:59:59+05:30`);
    const days = (d.getTime() - Date.now()) / 86_400_000;
    if (isNaN(days) || days < 0 || days > 90) throw new BadRequestException('Closing date must be between today and 90 days from now');
    return d;
  }
  const days = dto.daysOpen ?? fallbackDays;
  return days ? new Date(Date.now() + days * 86_400_000) : undefined;
}

export class SearchDto {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsString() district?: string;
  @IsOptional() @IsString() category?: string; // category slug
  @IsOptional() @IsEnum(JobType) type?: JobType;
  @IsOptional() @IsEnum(WorkMode) workMode?: WorkMode;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) salaryMin?: number;
  @IsOptional() @IsString() company?: string; // company slug
  @IsOptional() @IsIn(['newest', 'salary']) sort?: 'newest' | 'salary';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize?: number;
}

const publicCompany = (c?: Company) =>
  c && { id: c.id, name: c.name, slug: c.slug, logoUrl: c.logoUrl, verified: c.verified, industry: c.industry, about: c.about, website: c.website, size: c.size };

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(Job) private jobs: Repository<Job>,
    @InjectRepository(Company) private companies: Repository<Company>,
    @InjectRepository(Application) private applications: Repository<Application>,
    @InjectRepository(SavedJob) private savedJobs: Repository<SavedJob>,
    private alerts: AlertsService,
    private reports: AdminReportsService,
  ) {}

  private present(job: Job, opts: { full?: boolean; owner?: boolean } = {}) {
    const hide = !job.showSalary && !opts.owner;
    return {
      ...job,
      description: opts.full ? job.description : job.description.slice(0, 220),
      salaryMin: hide ? null : job.salaryMin,
      salaryMax: hide ? null : job.salaryMax,
      company: publicCompany(job.company),
    };
  }

  private liveQuery() {
    return this.jobs
      .createQueryBuilder('job')
      .leftJoinAndSelect('job.company', 'company')
      .leftJoinAndSelect('job.category', 'category')
      .where('job.status = :approved', { approved: JobStatus.APPROVED })
      .andWhere('job.expiresAt > now()');
  }

  async search(s: SearchDto) {
    const page = s.page ?? 1;
    const pageSize = s.pageSize ?? 20;
    const qb = this.liveQuery();

    // Every word must appear in the title, description, company or category name.
    // ILIKE works for Sinhala and Tamil text too; move to Meilisearch/Elasticsearch at scale.
    (s.q ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 6).forEach((word, i) => {
      const p = `w${i}`;
      qb.andWhere(
        new Brackets((b) =>
          b.where(`job.title ILIKE :${p}`).orWhere(`job.description ILIKE :${p}`)
            .orWhere(`company.name ILIKE :${p}`).orWhere(`category.nameEn ILIKE :${p}`),
        ),
        { [p]: `%${word.replace(/[%_\\]/g, '\\$&')}%` },
      );
    });
    if (s.district) qb.andWhere('job.district = :district', { district: s.district });
    if (s.category) qb.andWhere('category.slug = :cat', { cat: s.category });
    if (s.type) qb.andWhere('job.type = :type', { type: s.type });
    if (s.workMode) qb.andWhere('job.workMode = :mode', { mode: s.workMode });
    if (s.company) qb.andWhere('company.slug = :cslug', { cslug: s.company });
    if (s.salaryMin) {
      qb.andWhere('job.showSalary = true AND COALESCE(job.salaryMax, job.salaryMin) >= :smin', { smin: s.salaryMin });
    }

    qb.orderBy('job.featured', 'DESC');
    if (s.sort === 'salary') qb.addOrderBy('job.salaryMax', 'DESC', 'NULLS LAST');
    qb.addOrderBy('job.createdAt', 'DESC');

    const [items, total] = await qb.skip((page - 1) * pageSize).take(pageSize).getManyAndCount();
    return { items: items.map((j) => this.present(j)), total, page, pageSize, pages: Math.ceil(total / pageSize) };
  }

  async findOne(id: string, user?: AuthUser) {
    const job = await this.jobs.findOne({ where: { id }, relations: { company: true, category: true } });
    if (!job) throw new NotFoundException('Job not found');
    const isOwner = !!user && job.company!.ownerId === user.sub;
    const isAdmin = user?.role === Role.ADMIN;
    if (job.status !== JobStatus.APPROVED && !isOwner && !isAdmin) throw new NotFoundException('Job not found');

    if (!isOwner && !isAdmin) await this.jobs.increment({ id }, 'views', 1);

    let applied = false;
    let saved = false;
    if (user?.role === Role.SEEKER) {
      [applied, saved] = await Promise.all([
        this.applications.exists({ where: { jobId: id, userId: user.sub } }),
        this.savedJobs.exists({ where: { jobId: id, userId: user.sub } }),
      ]);
    }
    return { ...this.present(job, { full: true, owner: isOwner || isAdmin }), applied, saved, isOwner, expired: job.expiresAt < new Date() };
  }

  async similar(id: string) {
    const job = await this.jobs.findOneBy({ id });
    if (!job) return [];
    const items = await this.liveQuery()
      .andWhere('job.categoryId = :c AND job.id != :id', { c: job.categoryId, id })
      .orderBy('job.createdAt', 'DESC')
      .take(4)
      .getMany();
    return items.map((j) => this.present(j));
  }

  private async companyOf(userId: string) {
    const company = await this.companies.findOneBy({ ownerId: userId });
    if (!company) throw new ForbiddenException('Create your company profile first');
    return company;
  }

  async create(userId: string, dto: JobDto) {
    const company = await this.companyOf(userId);
    const { daysOpen, closingDate, ...data } = dto;
    const job = await this.jobs.save({
      ...data,
      companyId: company.id,
      // Verified companies go live immediately; others wait for admin review
      status: company.verified ? JobStatus.APPROVED : JobStatus.PENDING,
      expiresAt: resolveExpiry({ daysOpen, closingDate }, JOB_DEFAULT_DAYS)!,
    });
    if (job.status === JobStatus.APPROVED) this.alerts.onJobApproved(job.id).catch(() => undefined);
    else await this.reports.jobNeedsReview(job.id, 'new');
    return job;
  }

  private async ownedJob(userId: string, id: string) {
    const company = await this.companyOf(userId);
    const job = await this.jobs.findOneBy({ id, companyId: company.id });
    if (!job) throw new NotFoundException('Job not found');
    return { company, job };
  }

  async update(userId: string, id: string, dto: Partial<JobDto>) {
    const { company, job } = await this.ownedJob(userId, id);
    const { daysOpen, closingDate, ...data } = dto;
    const expiresAt = resolveExpiry({ daysOpen, closingDate });
    await this.jobs.update(id, {
      ...data,
      ...(expiresAt ? { expiresAt } : {}),
      // Edits from unverified companies go back for review
      ...(company.verified || job.status === JobStatus.CLOSED ? {} : { status: JobStatus.PENDING }),
    });
    // Tell admins only when it newly enters the queue (repeat edits while pending don't re-email)
    if (!company.verified && job.status !== JobStatus.CLOSED && job.status !== JobStatus.PENDING) await this.reports.jobNeedsReview(id, 'edited');
    return this.jobs.findOneBy({ id });
  }

  async setClosed(userId: string, id: string, closed: boolean) {
    const { company, job } = await this.ownedJob(userId, id);
    await this.jobs.update(id, { status: closed ? JobStatus.CLOSED : company.verified ? JobStatus.APPROVED : JobStatus.PENDING });
    if (!closed && !company.verified && job.status !== JobStatus.PENDING) await this.reports.jobNeedsReview(id, 'reopened');
    return this.jobs.findOneBy({ id });
  }

  async mine(userId: string) {
    const company = await this.companyOf(userId);
    return this.jobs
      .createQueryBuilder('job')
      .leftJoinAndSelect('job.category', 'category')
      .loadRelationCountAndMap('job.applicationCount', 'job.applications')
      .where('job.companyId = :cid', { cid: company.id })
      .orderBy('job.createdAt', 'DESC')
      .getMany();
  }

  async employerStats(userId: string) {
    const company = await this.companyOf(userId);
    const [active, pending, applications, views] = await Promise.all([
      this.jobs.count({ where: { companyId: company.id, status: JobStatus.APPROVED, expiresAt: MoreThan(new Date()) } }),
      this.jobs.count({ where: { companyId: company.id, status: JobStatus.PENDING } }),
      this.applications.count({ where: { job: { companyId: company.id } } }),
      this.jobs.sum('views', { companyId: company.id }),
    ]);
    return { active, pending, applications, views: views ?? 0, company };
  }

  async toggleSave(userId: string, jobId: string) {
    if (await this.savedJobs.exists({ where: { userId, jobId } })) {
      await this.savedJobs.delete({ userId, jobId });
      return { saved: false };
    }
    if (!(await this.jobs.exists({ where: { id: jobId } }))) throw new NotFoundException('Job not found');
    await this.savedJobs.insert({ userId, jobId });
    return { saved: true };
  }

  async saved(userId: string) {
    const rows = await this.savedJobs.find({
      where: { userId, job: { status: Not(JobStatus.REJECTED) } },
      relations: { job: { company: true, category: true } },
      order: { createdAt: 'DESC' },
    });
    return rows.map((r) => this.present(r.job!));
  }
}

@Controller('jobs')
export class JobsController {
  constructor(private jobs: JobsService) {}

  @Get()
  search(@Query() q: SearchDto) {
    return this.jobs.search(q);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Get('mine/list')
  mine(@CurrentUser() u: AuthUser) {
    return this.jobs.mine(u.sub);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Get('mine/stats')
  stats(@CurrentUser() u: AuthUser) {
    return this.jobs.employerStats(u.sub);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.SEEKER)
  @Get('saved/list')
  saved(@CurrentUser() u: AuthUser) {
    return this.jobs.saved(u.sub);
  }

  @UseGuards(OptionalAuthGuard)
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() u?: AuthUser) {
    return this.jobs.findOne(id, u);
  }

  @Get(':id/similar')
  similar(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobs.similar(id);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Post()
  create(@CurrentUser() u: AuthUser, @Body() dto: JobDto) {
    return this.jobs.create(u.sub, dto);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Patch(':id')
  update(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: JobDto) {
    return this.jobs.update(u.sub, id, dto);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Post(':id/close')
  close(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.jobs.setClosed(u.sub, id, true);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Post(':id/reopen')
  reopen(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.jobs.setClosed(u.sub, id, false);
  }

  @UseGuards(AuthGuard)
  @Roles(Role.SEEKER)
  @Post(':id/save')
  save(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.jobs.toggleSave(u.sub, id);
  }
}

@Module({ imports: [AlertsModule, AdminReportsModule], controllers: [JobsController], providers: [JobsService] })
export class JobsModule {}
