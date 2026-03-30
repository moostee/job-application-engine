import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';

function getBearerToken(req: Request): string | null {
  const header = req.headers['authorization'];
  if (!header) return null;
  const value = Array.isArray(header) ? header[0] : header;
  const m = value.match(/^Bearer\s+(.+)$/i);
  return m?.[1] ?? null;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: unknown }>();
    const token = getBearerToken(req);
    if (!token) throw new UnauthorizedException('Missing bearer token');
    const user = await this.auth.verifyBearerToken(token);
    (req as any).user = user;
    return true;
  }
}

