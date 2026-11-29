import { BadRequestException, Body, Controller, Get, Module, NotFoundException, Param, Post, Put, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import type { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IsIn, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';
import { Company, JobStatus, Role } from '../entities';
import { AuthGuard, AuthUser, CurrentUser, Roles } from '../auth/auth.guard';
import { logoPath, logoUploadOptions, sendStoredFile, storeFile } from '../common/upload';
import { DISTRICTS } from '../common/constants';

class CompanyDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) name?: string;
  @IsOptional() @IsUrl({ require_protocol: true }) website?: string;
  @IsOptional() @IsString() @MaxLength(5000) about?: string;
  @IsOptional() @IsString() @MaxLength(80) industry?: string;
  @IsOptional() @IsIn(DISTRICTS as unknown as string[]) district?: string;
  @IsOptional() @IsIn(['1-10', '11-50', '51-200', '201-1000', '1000+']) size?: string;
}

const PUBLIC_FIELDS = ['id', 'name', 'slug', 'logoUrl', 'website', 'about', 'industry', 'district', 'size', 'verified', 'createdAt'] as const;

@Controller('companies')
export class CompaniesController {
  constructor(@InjectRepository(Company) private companies: Repository<Company>) {}

  /** Companies hiring right now, most open jobs first (home page). */
  @Get()
  async list() {
    const rows = await this.companies
      .createQueryBuilder('c')
      .innerJoin('c.jobs', 'j', 'j.status = :s AND j.expiresAt > now()', { s: JobStatus.APPROVED })
      .select(['c.id AS id', 'c.name AS name', 'c.slug AS slug', 'c."logoUrl" AS "logoUrl"', 'c.verified AS verified', 'c.industry AS industry'])
      .addSelect('COUNT(j.id)::int', 'jobCount')
      .groupBy('c.id')
      .orderBy('"jobCount"', 'DESC')
      .limit(12)
      .getRawMany();
    return rows;
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Get('me/profile')
  async mine(@CurrentUser() u: AuthUser) {
    const c = await this.companies.findOneBy({ ownerId: u.sub });
    if (!c) throw new NotFoundException('No company profile');
    return c;
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Put('me/profile')
  async update(@CurrentUser() u: AuthUser, @Body() dto: CompanyDto) {
    await this.companies.update({ ownerId: u.sub }, dto);
    return this.companies.findOneBy({ ownerId: u.sub });
  }

  @UseGuards(AuthGuard)
  @Roles(Role.EMPLOYER)
  @Post('me/logo')
  @UseInterceptors(FileInterceptor('logo', logoUploadOptions))
  async logo(@CurrentUser() u: AuthUser, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Please choose an image');
    await this.companies.update({ ownerId: u.sub }, { logoUrl: logoPath(await storeFile('logos', file)) });
    return this.companies.findOneBy({ ownerId: u.sub });
  }

  @Get(':slug')
  async bySlug(@Param('slug') slug: string) {
    const c = await this.companies.findOne({ where: { slug }, select: [...PUBLIC_FIELDS] });
    if (!c) throw new NotFoundException('Company not found');
    return c;
  }
}

/** Company logos are public; they're streamed from storage and cached by browsers for a year. */
@Controller('files')
export class FilesController {
  @Get('logos/:name')
  async logo(@Param('name') name: string, @Res() res: Response) {
    await sendStoredFile(res, `logos/${name}`, { cacheSeconds: 31_536_000 });
  }
}

@Module({ controllers: [CompaniesController, FilesController] })
export class CompaniesModule {}
