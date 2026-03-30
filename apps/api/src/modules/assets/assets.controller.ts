import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { z } from 'zod';
import { DbService } from '../db/db.service';
import { UseAuth } from '../auth/use-auth.decorator';
import { AuthenticatedRequest } from '../auth/auth.types';
import { AuditService } from '../audit/audit.service';

const GenerateSchema = z.object({
  kinds: z
    .array(z.enum(['TAILORED_RESUME', 'COVER_LETTER', 'SCREENING_ANSWERS', 'RECRUITER_INTRO']))
    .default(['COVER_LETTER', 'RECRUITER_INTRO']),
});

@Controller('/jobs/:jobId/assets')
@UseAuth()
export class AssetsController {
  constructor(
    private readonly db: DbService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async list(@Req() req: AuthenticatedRequest, @Param('jobId') jobId: string) {
    const profile = await this.db.pool.query(
      `select id from profiles where user_id = $1 order by version desc limit 1`,
      [req.user.sub],
    );
    if (!profile.rows[0]) return { items: [] };
    const result = await this.db.pool.query(
      `select * from generated_assets where job_id = $1 and profile_id = $2 order by created_at desc`,
      [jobId, profile.rows[0].id],
    );
    return { items: result.rows };
  }

  @Post('/generate')
  async generate(@Req() req: AuthenticatedRequest, @Param('jobId') jobId: string, @Body() body: unknown) {
    const data = GenerateSchema.parse(body);
    const profile = await this.db.pool.query(
      `select id from profiles where user_id = $1 order by version desc limit 1`,
      [req.user.sub],
    );
    if (!profile.rows[0]) throw new Error('No profile found');

    const created: any[] = [];
    for (const kind of data.kinds) {
      const content =
        kind === 'RECRUITER_INTRO'
          ? { text: 'Draft recruiter intro (placeholder). AI generation is wired in later milestones.' }
          : { text: 'Draft asset (placeholder). AI generation is wired in later milestones.' };

      const res = await this.db.pool.query(
        `insert into generated_assets(job_id, profile_id, kind, content_jsonb, evidence_jsonb, model_metadata_jsonb)
         values ($1,$2,$3,$4::jsonb,'[]'::jsonb,'{}'::jsonb)
         on conflict (job_id, profile_id, kind)
         do update set content_jsonb = excluded.content_jsonb,
                       created_at = now()
         returning *`,
        [jobId, profile.rows[0].id, kind, JSON.stringify(content)],
      );
      created.push(res.rows[0]);
    }

    await this.audit.log({
      userId: req.user.sub,
      action: 'ASSET_GENERATE',
      entityType: 'job',
      entityId: jobId,
      payload: { kinds: data.kinds },
    });

    return { items: created };
  }
}

