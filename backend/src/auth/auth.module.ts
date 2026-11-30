import { BadRequestException, Body, Controller, Get, Global, Injectable, Module, Patch, Post, UnauthorizedException, UseGuards } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Throttle } from '@nestjs/throttler';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Equals, IsEmail, IsEnum, IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { IsNull, MoreThan } from 'typeorm';
import { createHash, randomBytes } from 'crypto';
import { Lang, PasswordReset, Role, User } from '../entities';
import { passwordProblem } from '../common/password';
import { NotificationsService } from '../alerts/notifications.service';
import { passwordChangedEmail, passwordResetEmail, welcomeEmail } from '../emails/templates';
import { AuthGuard, AuthUser, CurrentUser, OptionalAuthGuard } from './auth.guard';
import { TERMS_VERSION, normaliseLkPhone, slugify } from '../common/constants';

class RegisterDto {
  @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @IsEmail() email!: string;
  @IsString() @MaxLength(100) password!: string;
  @IsOptional() @IsString() phone?: string;
  @IsIn(['SEEKER', 'EMPLOYER']) role!: 'SEEKER' | 'EMPLOYER';
  @IsOptional() @IsString() @MaxLength(120) companyName?: string;
  @IsOptional() @IsEnum(Lang) language?: Lang;
  @Equals(true, { message: 'You must accept the Terms of Use and Privacy Policy' }) acceptTerms!: boolean;
}

class LoginDto {
  @IsEmail() email!: string;
  @IsString() password!: string;
}

class ForgotDto {
  @IsEmail() email!: string;
}

class ResetDto {
  @IsString() @MinLength(20) token!: string;
  @IsString() @MaxLength(100) password!: string;
}

class ChangePasswordDto {
  @IsString() currentPassword!: string;
  @IsString() @MaxLength(100) newPassword!: string;
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
const RESET_MINUTES = 30;

class UpdateMeDto {
  @IsOptional() @IsString() @MinLength(2) name?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsEnum(Lang) language?: Lang;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(PasswordReset) private resets: Repository<PasswordReset>,
    private jwt: JwtService,
    private notify: NotificationsService,
    private config: ConfigService,
  ) {}

  private get site() {
    return this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
  }

  private assertStrong(password: string, ctx: { email?: string; name?: string }) {
    const problem = passwordProblem(password, ctx);
    if (problem) throw new BadRequestException(problem);
  }

  /** Always answers the same way so nobody can find out which emails are registered. */
  async forgotPassword(email: string) {
    const user = await this.users.findOneBy({ email: email.toLowerCase().trim() });
    if (user?.isActive) {
      const token = randomBytes(32).toString('hex');
      await this.resets.update({ userId: user.id, usedAt: IsNull() }, { usedAt: new Date() }); // invalidate older links
      await this.resets.insert({ userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000) });
      const link = `${this.site}/reset-password?token=${token}`;
      await this.notify.send(user.email, passwordResetEmail({ lang: user.language, site: this.site, name: user.name, email: user.email, link }));
    }
    return { ok: true };
  }

  async checkResetToken(token: string) {
    const reset = await this.resets.findOne({ where: { tokenHash: sha256(token), usedAt: IsNull(), expiresAt: MoreThan(new Date()) }, relations: { user: true } });
    if (!reset) throw new BadRequestException('This reset link is invalid or has expired. Please request a new one.');
    return reset;
  }

  async resetPassword(dto: ResetDto) {
    const reset = await this.checkResetToken(dto.token);
    const user = reset.user!;
    this.assertStrong(dto.password, user);
    await this.users.update(user.id, { passwordHash: await bcrypt.hash(dto.password, 10), passwordChangedAt: new Date() });
    await this.resets.update({ userId: user.id, usedAt: IsNull() }, { usedAt: new Date() });
    await this.notify.send(user.email, passwordChangedEmail({ lang: user.language, site: this.site, name: user.name, email: user.email, when: new Date() }));
    if (user.phone) await this.notify.sendSms(user.phone, 'Rassa.lk: your password was just reset. If this was not you, contact support.');
    // Sign them straight in with a fresh session
    return { token: this.sign(user), user: this.publicUser(user) };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.users.findOne({ where: { id: userId }, select: { id: true, email: true, name: true, role: true, phone: true, language: true, passwordHash: true } });
    if (!user || !(await bcrypt.compare(dto.currentPassword, user.passwordHash))) {
      throw new BadRequestException('Your current password is incorrect');
    }
    if (dto.currentPassword === dto.newPassword) throw new BadRequestException('New password must be different from the current one');
    this.assertStrong(dto.newPassword, user);
    await this.users.update(userId, { passwordHash: await bcrypt.hash(dto.newPassword, 10), passwordChangedAt: new Date() });
    this.notify.send(user.email, passwordChangedEmail({ lang: user.language, site: this.site, name: user.name, email: user.email, when: new Date() })).catch(() => undefined);
    // Other devices are signed out; this one gets a fresh token
    return { token: this.sign(user), user: this.publicUser(user) };
  }

  private sign(user: User) {
    const payload: AuthUser = { sub: user.id, email: user.email, role: user.role, name: user.name };
    return this.jwt.sign(payload);
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    if (await this.users.exists({ where: { email } })) {
      throw new BadRequestException('An account with this email already exists');
    }
    let phone: string | null = null;
    if (dto.phone) {
      phone = normaliseLkPhone(dto.phone);
      if (!phone) throw new BadRequestException('Enter a valid Sri Lankan mobile number, e.g. 077 123 4567');
    }
    this.assertStrong(dto.password, { email, name: dto.name });
    if (dto.role === 'EMPLOYER' && !dto.companyName?.trim()) {
      throw new BadRequestException('Company name is required for employers');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.users.manager.transaction(async (tx) => {
      const u = await tx.save(User, {
        email, phone, passwordHash, name: dto.name.trim(), role: dto.role as Role, language: dto.language ?? Lang.EN,
        termsAcceptedAt: new Date(), termsVersion: TERMS_VERSION,
      });
      if (dto.role === 'SEEKER') {
        await tx.insert('seeker_profiles', { userId: u.id });
      } else {
        const name = dto.companyName!.trim();
        await tx.insert('companies', { ownerId: u.id, name, slug: `${slugify(name) || 'company'}-${Math.random().toString(36).slice(2, 6)}` });
      }
      return u;
    });
    this.notify
      .send(user.email, welcomeEmail({ lang: user.language, site: this.site, name: user.name, role: dto.role, company: dto.companyName?.trim() }))
      .catch(() => undefined);
    return { token: this.sign(user), user: this.publicUser(user) };
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOne({
      where: { email: dto.email.toLowerCase().trim() },
      select: { id: true, email: true, name: true, role: true, phone: true, language: true, isActive: true, passwordHash: true },
    });
    if (!user || !user.isActive || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Incorrect email or password');
    }
    return { token: this.sign(user), user: this.publicUser(user) };
  }

  async me(userId: string) {
    const user = await this.users.findOne({ where: { id: userId }, relations: { company: true, profile: true } });
    if (!user) throw new UnauthorizedException();
    return { ...this.publicUser(user), company: user.company ?? null, profile: user.profile ?? null };
  }

  async updateMe(userId: string, dto: UpdateMeDto) {
    const data: Partial<User> = { ...dto } as Partial<User>;
    if (dto.phone !== undefined) {
      data.phone = dto.phone ? normaliseLkPhone(dto.phone) : null;
      if (dto.phone && !data.phone) throw new BadRequestException('Enter a valid Sri Lankan mobile number');
    }
    await this.users.update(userId, data);
    return this.me(userId);
  }

  publicUser(u: User) {
    return { id: u.id, email: u.email, name: u.name, role: u.role, phone: u.phone, language: u.language };
  }
}

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('forgot-password')
  forgot(@Body() dto: ForgotDto) {
    return this.auth.forgotPassword(dto.email);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('reset-password/check')
  async checkReset(@Body() dto: { token: string }) {
    const r = await this.auth.checkResetToken(String(dto.token ?? ''));
    return { email: r.user!.email, name: r.user!.name };
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('reset-password')
  reset(@Body() dto: ResetDto) {
    return this.auth.resetPassword(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseGuards(AuthGuard)
  @Post('change-password')
  changePassword(@CurrentUser() user: AuthUser, @Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(user.sub, dto);
  }

  @UseGuards(AuthGuard)
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.sub);
  }

  @UseGuards(AuthGuard)
  @Patch('me')
  updateMe(@CurrentUser() user: AuthUser, @Body() dto: UpdateMeDto) {
    return this.auth.updateMe(user.sub, dto);
  }
}

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET', 'dev-secret-change-me'),
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, OptionalAuthGuard, NotificationsService],
  exports: [JwtModule, AuthGuard, OptionalAuthGuard],
})
export class AuthModule {}
