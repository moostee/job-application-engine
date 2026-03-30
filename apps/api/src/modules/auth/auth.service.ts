import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DbService } from '../db/db.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DbService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
  ) {}

  async register(email: string, password: string) {
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await this.db.pool.query(
      `insert into users(email, password_hash) values($1,$2)
       returning id, email, created_at`,
      [email.toLowerCase(), passwordHash],
    );
    const user = result.rows[0];
    await this.audit.log({ userId: user.id, action: 'AUTH_REGISTER', entityType: 'user', entityId: user.id });
    return user;
  }

  async login(email: string, password: string) {
    const result = await this.db.pool.query(`select id, email, password_hash from users where email = $1`, [
      email.toLowerCase(),
    ]);
    const user = result.rows[0];
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    const token = await this.jwt.signAsync({ sub: user.id, email: user.email });
    await this.audit.log({ userId: user.id, action: 'AUTH_LOGIN', entityType: 'user', entityId: user.id });
    return { token };
  }

  async verifyBearerToken(token: string) {
    try {
      return await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}

