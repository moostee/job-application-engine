import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ProfileSchema } from '@jac/shared';
import { DbService } from '../db/db.service';
import { UseAuth } from '../auth/use-auth.decorator';
import { AuthenticatedRequest } from '../auth/auth.types';

@Controller('/profiles')
@UseAuth()
export class ProfilesController {
  constructor(private readonly db: DbService) {}

  @Get('/latest')
  async latest(@Req() req: AuthenticatedRequest) {
    const result = await this.db.pool.query(
      `select * from profiles where user_id = $1 order by version desc limit 1`,
      [req.user.sub],
    );
    return result.rows[0] ?? null;
  }

  @Post()
  async create(@Req() req: AuthenticatedRequest, @Body() body: unknown) {
    const profile = ProfileSchema.parse(body);
    const current = await this.db.pool.query(`select coalesce(max(version), 0) as v from profiles where user_id = $1`, [
      req.user.sub,
    ]);
    const nextVersion = Number(current.rows[0]?.v ?? 0) + 1;
    const result = await this.db.pool.query(
      `insert into profiles(user_id, version, data_jsonb)
       values ($1,$2,$3::jsonb)
       returning *`,
      [req.user.sub, nextVersion, JSON.stringify(profile)],
    );
    return result.rows[0];
  }
}

