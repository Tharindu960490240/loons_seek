import { BadRequestException, Body, Controller, Get, Module, NotFoundException, Post, Put, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsDateString, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import type { Response } from 'express';
import { Role, SeekerProfile } from '../entities';
import { AuthGuard, AuthUser, CurrentUser, Roles } from '../auth/auth.guard';
import { cvUploadOptions, fileUrl } from '../common/upload';
import { DISTRICTS } from '../common/constants';
import { sendCv } from '../applications/applications.module';

class ProfileDto {
  @IsOptional() @IsString() @MaxLength(120) headline?: string;
  @IsOptional() @IsString() @MaxLength(3000) summary?: string;
  @IsOptional() @IsIn(DISTRICTS as unknown as string[]) district?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) skills?: string[];
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(60) experience?: number;
  @IsOptional() @IsDateString() availableFrom?: string;
}

@UseGuards(AuthGuard)
@Roles(Role.SEEKER)
@Controller('profile')
export class ProfileController {
  constructor(@InjectRepository(SeekerProfile) private profiles: Repository<SeekerProfile>) {}

  private async getOrCreate(userId: string) {
    return (await this.profiles.findOneBy({ userId })) ?? this.profiles.save({ userId });
  }

  @Get()
  get(@CurrentUser() u: AuthUser) {
    return this.getOrCreate(u.sub);
  }

  @Put()
  async update(@CurrentUser() u: AuthUser, @Body() dto: ProfileDto) {
    const p = await this.getOrCreate(u.sub);
    return this.profiles.save({ ...p, ...dto });
  }

  @Post('cv')
  @UseInterceptors(FileInterceptor('cv', cvUploadOptions))
  async uploadCv(@CurrentUser() u: AuthUser, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Please choose a CV file');
    const p = await this.getOrCreate(u.sub);
    return this.profiles.save({ ...p, cvUrl: fileUrl('cvs', file.filename), cvName: file.originalname });
  }

  @Get('cv')
  async downloadCv(@CurrentUser() u: AuthUser, @Res() res: Response) {
    const p = await this.profiles.findOneBy({ userId: u.sub });
    if (!p?.cvUrl) throw new NotFoundException('No CV uploaded');
    sendCv(res, p.cvUrl, p.cvName);
  }
}

@Module({ controllers: [ProfileController] })
export class ProfileModule {}
