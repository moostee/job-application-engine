import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { z } from 'zod';
import { DbService } from '../db/db.service';
import { UseAuth } from '../auth/use-auth.decorator';
import { AuthenticatedRequest } from '../auth/auth.types';

const CreateApplicationSchema = z.object({ jobId: z.string().uuid() });
const PatchStatusSchema = z.object({
  status: z.enum(['SAVED', 'REVIEWED', 'READY', 'SUBMITTED', 'INTERVIEW', 'REJECTED', 'OFFER']),
  notes: z.string().optional(),
});

@Controller('/applications')
@UseAuth()
export class ApplicationsController {
  constructor(private readonly db: DbService) {}

  @Get()
  async list(@Req() req: AuthenticatedRequest) {
    const result = await this.db.pool.query(
      `select a.*, j.company, j.title, j.apply_url
       from applications a
       join jobs j on j.id = a.job_id
       where a.user_id = $1
       order by a.last_activity_at desc`,
      [req.user.sub],
    );
    return { items: result.rows };
  }

  @Post()
  async create(@Req() req: AuthenticatedRequest, @Body() body: unknown) {
    const data = CreateApplicationSchema.parse(body);
    const result = await this.db.pool.query(
      `insert into applications(user_id, job_id, status)
       values ($1,$2,'SAVED')
       on conflict (user_id, job_id) do update set last_activity_at = now()
       returning *`,
      [req.user.sub, data.jobId],
    );
    return result.rows[0];
  }

  @Patch('/:id/status')
  async updateStatus(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() body: unknown) {
    const data = PatchStatusSchema.parse(body);
    const result = await this.db.pool.query(
      `update applications
       set status = $1,
           notes = coalesce($2, notes),
           last_activity_at = now(),
           updated_at = now()
       where id = $3 and user_id = $4
       returning *`,
      [data.status, data.notes ?? null, id, req.user.sub],
    );
    return result.rows[0] ?? null;
  }
}

