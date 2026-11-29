import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { Role, User } from '../entities';

export interface AuthUser {
  sub: string;
  email: string;
  role: Role;
  name: string;
  iat?: number;
}

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest().user;
});

function extractToken(req: any): string | null {
  const header: string | undefined = req.headers?.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
}

/** Requires a valid JWT; optionally restricts to roles set with @Roles(). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private reflector: Reflector, private db: DataSource) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const token = extractToken(req);
    if (!token) throw new UnauthorizedException('Please log in');
    try {
      req.user = await this.jwt.verifyAsync<AuthUser>(token);
    } catch {
      throw new UnauthorizedException('Session expired, please log in again');
    }
    // Sign out everywhere after a password change or reset
    const u = await this.db.getRepository(User).findOne({ where: { id: req.user.sub }, select: { id: true, isActive: true, passwordChangedAt: true } });
    if (!u || !u.isActive) throw new UnauthorizedException('Account not found');
    if (u.passwordChangedAt && (req.user.iat ?? 0) * 1000 < u.passwordChangedAt.getTime() - 1000) {
      throw new UnauthorizedException('Your password was changed. Please log in again');
    }
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (roles?.length && !roles.includes(req.user.role)) {
      throw new ForbiddenException('You do not have access to this action');
    }
    return true;
  }
}

/** Attaches req.user if a valid token is present, but never blocks. */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private jwt: JwtService) {}
  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const token = extractToken(req);
    if (token) {
      try {
        req.user = await this.jwt.verifyAsync<AuthUser>(token);
      } catch {
        /* ignore */
      }
    }
    return true;
  }
}
