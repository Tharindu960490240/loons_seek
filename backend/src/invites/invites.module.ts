import {
  BadRequestException, Body, ConflictException, Controller, Get, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Post, Query, UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Throttle } from '@nestjs/throttler';
import { Brackets, Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { Transform, Type } from 'class-transformer';
import { Equals, IsBoolean, IsEmail, IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { CompanyInvite, InviteStatus, Lang, Role, User } from '../entities';
import { AuthGuard, AuthUser, CurrentUser, Roles } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.module';
import { NotificationsService } from '../alerts/notifications.service';
import { companyInviteEmail, welcomeEmail } from '../emails/templates';
import { TERMS_VERSION, normaliseLkPhone, slugify } from '../common/constants';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
const INVITE_DAYS = 14;
/** The first email plus two reminders. After that we stop, so nobody is pestered. */
const MAX_SENDS = 3;
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

class CreateInviteDto {
  @Transform(trim) @IsString() @MinLength(2) @MaxLength(120) companyName!: string;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value)) @IsEmail({}, { message: 'Enter a valid email address' }) email!: string;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(80) contactName?: string;
  @IsOptional() @IsEnum(Lang) language?: Lang;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(500) note?: string;
  @IsOptional() @IsBoolean() autoVerify?: boolean;
}

type ListStatus = 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED' | 'ALL';
class ListInvitesDto {
  @IsOptional() @IsIn(['PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED', 'ALL']) status?: ListStatus;
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize?: number;
}

class TokenDto {
  @IsString() @MinLength(20) @MaxLength(200) token!: string;
}

class AcceptInviteDto extends TokenDto {
  @Transform(trim) @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @Transform(trim) @IsString() @MinLength(2) @MaxLength(120) companyName!: string;
  @IsString() @MaxLength(100) password!: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsEnum(Lang) language?: Lang;
  @Equals(true, { message: 'You must accept the Terms of Use and Privacy Policy' }) acceptTerms!: boolean;
}

@Injectable()
export class InvitesService {
  constructor(
    @InjectRepository(CompanyInvite) private invites: Repository<CompanyInvite>,
    @InjectRepository(User) private users: Repository<User>,
    private auth: AuthService,
    private notify: NotificationsService,
    private config: ConfigService,
  ) {}

  private get site() {
    return this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
  }

  /** What the admin screen shows: the stored status, with old pending invites shown as EXPIRED. */
  private view(i: CompanyInvite) {
    const expired = i.status === InviteStatus.PENDING && i.expiresAt.getTime() < Date.now();
    const { tokenHash: _hidden, invitedBy, ...rest } = i;
    return {
      ...rest,
      status: (expired ? 'EXPIRED' : i.status) as ListStatus,
      invitedByName: invitedBy?.name ?? null,
      canResend: (i.status === InviteStatus.PENDING) && i.sendCount < MAX_SENDS,
      sendsLeft: Math.max(0, MAX_SENDS - i.sendCount),
    };
  }

  /** New random token, saved hashed; the raw token goes only into the email. */
  private freshToken() {
    const token = randomBytes(32).toString('base64url');
    return { token, tokenHash: sha256(token), expiresAt: new Date(Date.now() + INVITE_DAYS * 864e5) };
  }

  private async sendEmail(invite: CompanyInvite, token: string, inviterName: string) {
    await this.notify.send(
      invite.email,
      companyInviteEmail({
        lang: invite.language, site: this.site, company: invite.companyName, contactName: invite.contactName,
        inviter: inviterName.split(' ')[0], note: invite.note, link: `${this.site}/join?token=${token}`, expiresAt: invite.expiresAt,
      }),
    );
  }

  async list(q: ListInvitesDto) {
    const status = q.status ?? 'ALL';
    const page = q.page ?? 1;
    const pageSize = q.pageSize ?? 10;
    const term = q.q?.trim();
    const base = () => {
      const qb = this.invites.createQueryBuilder('i');
      if (term) {
        const like = `%${term.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
        qb.andWhere(new Brackets((b) => b.where('i.companyName ILIKE :like', { like }).orWhere('i.email ILIKE :like', { like }).orWhere('i.contactName ILIKE :like', { like })));
      }
      return qb;
    };
    const filter = (qb: ReturnType<typeof base>, s: ListStatus) => {
      if (s === 'EXPIRED') qb.andWhere('i.status = :p AND i.expiresAt < now()', { p: InviteStatus.PENDING });
      else if (s === 'PENDING') qb.andWhere('i.status = :p AND i.expiresAt >= now()', { p: InviteStatus.PENDING });
      else if (s !== 'ALL') qb.andWhere('i.status = :s', { s });
      return qb;
    };
    const listQb = filter(base(), status).leftJoinAndSelect('i.invitedBy', 'by').orderBy('i.createdAt', 'DESC').skip((page - 1) * pageSize).take(pageSize);
    const statuses: ListStatus[] = ['PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED', 'ALL'];
    const [[items, total], ...counts] = await Promise.all([listQb.getManyAndCount(), ...statuses.map((s) => filter(base(), s).getCount())]);
    return {
      items: items.map((i) => this.view(i)), total, page, pageSize,
      counts: Object.fromEntries(statuses.map((s, i) => [s, counts[i]])) as Record<ListStatus, number>,
    };
  }

  async create(admin: AuthUser, dto: CreateInviteDto) {
    if (await this.users.exists({ where: { email: dto.email } })) {
      throw new ConflictException('Someone already has a Loons Seek account with this email.');
    }
    const open = await this.invites.findOne({ where: { email: dto.email, status: InviteStatus.PENDING }, order: { createdAt: 'DESC' } });
    if (open && open.expiresAt.getTime() > Date.now()) {
      throw new ConflictException('This email already has an open invite. Use Resend on that invite instead.');
    }
    const { token, tokenHash, expiresAt } = this.freshToken();
    const invite = await this.invites.save(
      this.invites.create({
        companyName: dto.companyName, email: dto.email, contactName: dto.contactName || null, language: dto.language ?? Lang.EN,
        note: dto.note || null, autoVerify: !!dto.autoVerify, tokenHash, expiresAt, invitedById: admin.sub, sendCount: 1, lastSentAt: new Date(),
      }),
    );
    await this.sendEmail(invite, token, admin.name);
    return this.view(invite);
  }

  async resend(admin: AuthUser, id: string) {
    const invite = await this.invites.findOneBy({ id });
    if (!invite) throw new NotFoundException('Invite not found');
    if (invite.status !== InviteStatus.PENDING) throw new BadRequestException(`This invite has already been ${invite.status === InviteStatus.ACCEPTED ? 'accepted' : 'cancelled'}.`);
    if (invite.sendCount >= MAX_SENDS) throw new BadRequestException(`This invite has been sent ${MAX_SENDS} times already. We stop there so the company isn't pestered.`);
    if (await this.users.exists({ where: { email: invite.email } })) throw new ConflictException('This email has signed up since the invite was sent.');
    // A new link replaces the old one, which stops working
    const { token, tokenHash, expiresAt } = this.freshToken();
    Object.assign(invite, { tokenHash, expiresAt, sendCount: invite.sendCount + 1, lastSentAt: new Date() });
    await this.invites.save(invite);
    await this.sendEmail(invite, token, admin.name);
    return this.view(invite);
  }

  async revoke(id: string) {
    const invite = await this.invites.findOneBy({ id });
    if (!invite) throw new NotFoundException('Invite not found');
    if (invite.status === InviteStatus.ACCEPTED) throw new BadRequestException('This company has already joined.');
    await this.invites.update(id, { status: InviteStatus.REVOKED });
    return this.view({ ...invite, status: InviteStatus.REVOKED });
  }

  /** Finds a usable invite or explains, in plain words, why the link doesn't work. */
  private async usable(token: string) {
    const invite = await this.invites.findOneBy({ tokenHash: sha256(token) });
    if (!invite) throw new BadRequestException('This invite link is not valid. It may have been replaced by a newer email; use the link in the latest one.');
    if (invite.status === InviteStatus.ACCEPTED) throw new BadRequestException('This invite has already been used. Sign in with the email and password you chose.');
    if (invite.status === InviteStatus.REVOKED) throw new BadRequestException('This invite has been cancelled. Contact the Loons Seek team if you still want to join.');
    if (invite.expiresAt.getTime() < Date.now()) throw new BadRequestException('This invite has expired. Ask the Loons Seek team to send a new one, or register as an employer yourself.');
    return invite;
  }

  async check(token: string) {
    const i = await this.usable(token);
    return { companyName: i.companyName, contactName: i.contactName, email: i.email, language: i.language, expiresAt: i.expiresAt };
  }

  async accept(dto: AcceptInviteDto) {
    const invite = await this.usable(dto.token);
    if (await this.users.exists({ where: { email: invite.email } })) {
      throw new ConflictException('An account with this email already exists. Please sign in instead.');
    }
    let phone: string | null = null;
    if (dto.phone?.trim()) {
      phone = normaliseLkPhone(dto.phone);
      if (!phone) throw new BadRequestException('Enter a valid Sri Lankan mobile number, e.g. 077 123 4567');
    }
    this.auth.assertStrong(dto.password, { email: invite.email, name: dto.name });
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const language = dto.language ?? invite.language;

    const user = await this.users.manager.transaction(async (tx) => {
      // Lock the invite row so a double-click can't create two accounts
      const fresh = await tx.findOne(CompanyInvite, { where: { id: invite.id }, lock: { mode: 'pessimistic_write' } });
      if (!fresh || fresh.status !== InviteStatus.PENDING) throw new BadRequestException('This invite has already been used.');
      const u = await tx.save(User, {
        email: invite.email, phone, passwordHash, name: dto.name, role: Role.EMPLOYER, language,
        termsAcceptedAt: new Date(), termsVersion: TERMS_VERSION,
      });
      await tx.insert('companies', {
        ownerId: u.id, name: dto.companyName, verified: invite.autoVerify,
        slug: `${slugify(dto.companyName) || 'company'}-${Math.random().toString(36).slice(2, 6)}`,
      });
      await tx.update(CompanyInvite, invite.id, { status: InviteStatus.ACCEPTED, acceptedAt: new Date(), acceptedUserId: u.id });
      return u;
    });
    this.notify
      .send(user.email, welcomeEmail({ lang: user.language, site: this.site, name: user.name, role: 'EMPLOYER', company: dto.companyName }))
      .catch(() => undefined);
    return { token: this.auth.sign(user), user: this.auth.publicUser(user) };
  }
}

@UseGuards(AuthGuard)
@Roles(Role.ADMIN)
@Controller('admin/invites')
export class AdminInvitesController {
  constructor(private invites: InvitesService) {}

  @Get()
  list(@Query() q: ListInvitesDto) {
    return this.invites.list(q);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post()
  create(@CurrentUser() admin: AuthUser, @Body() dto: CreateInviteDto) {
    return this.invites.create(admin, dto);
  }

  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Post(':id/resend')
  resend(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.invites.resend(admin, id);
  }

  @Post(':id/revoke')
  revoke(@Param('id', ParseUUIDPipe) id: string) {
    return this.invites.revoke(id);
  }
}

/** Public: used by the /join page. Rate-limited because anyone can call it. */
@Controller('auth/invite')
export class PublicInvitesController {
  constructor(private invites: InvitesService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('check')
  check(@Body() dto: TokenDto) {
    return this.invites.check(dto.token);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('accept')
  accept(@Body() dto: AcceptInviteDto) {
    return this.invites.accept(dto);
  }
}

@Module({ controllers: [AdminInvitesController, PublicInvitesController], providers: [InvitesService, NotificationsService] })
export class InvitesModule {}
