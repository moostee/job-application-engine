import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { DbService } from '../db/db.service';
import { UseAuth } from '../auth/use-auth.decorator';
import { createHash } from 'node:crypto';
import { AuditService } from '../audit/audit.service';

const ImportJobSchema = z.object({
  sourceKey: z.string().min(1),
  externalId: z.string().min(1).optional(),
  company: z.string().min(1),
  title: z.string().min(1),
  location: z.string().default(''),
  applyUrl: z.string().url(),
  description: z.string().default(''),
  requirements: z.string().default(''),
  keywords: z.array(z.string().min(1)).default([]),
});

function canonicalHash(input: { company: string; title: string; location: string; applyUrl: string }) {
  const s = `${input.company.trim().toLowerCase()}|${input.title.trim().toLowerCase()}|${input.location
    .trim()
    .toLowerCase()}|${input.applyUrl.trim()}`;
  return createHash('sha256').update(s).digest('hex');
}

@Controller('/jobs')
@UseAuth()
export class JobsController {
  constructor(
    private readonly db: DbService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async list(@Query('limit') limitRaw?: string) {
    const limit = Math.min(Math.max(Number(limitRaw ?? '50') || 50, 1), 200);
    const result = await this.db.pool.query(
      `select j.*, js.key as source_key
       from jobs j
       join job_sources js on js.id = j.job_source_id
       order by j.discovered_at desc
       limit $1`,
      [limit],
    );
    return { items: result.rows };
  }

  @Get('/:id')
  async get(@Param('id') id: string) {
    const result = await this.db.pool.query(
      `select j.*, js.key as source_key
       from jobs j
       join job_sources js on js.id = j.job_source_id
       where j.id = $1`,
      [id],
    );
    return result.rows[0] ?? null;
  }

  @Post('/import')
  async importJob(@Body() body: unknown) {
    const data = ImportJobSchema.parse(body);

    const source = await this.db.pool.query(`select id from job_sources where key = $1`, [data.sourceKey]);
    if (!source.rows[0]) {
      throw new Error(`Unknown sourceKey: ${data.sourceKey}`);
    }

    const ch = canonicalHash({
      company: data.company,
      title: data.title,
      location: data.location,
      applyUrl: data.applyUrl,
    });

    const result = await this.db.pool.query(
      `insert into jobs(job_source_id, external_id, company, title, location, description, requirements, keywords_jsonb, apply_url, canonical_hash)
       values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10)
       on conflict (job_source_id, canonical_hash)
       do update set updated_at = now()
       returning *`,
      [
        source.rows[0].id,
        data.externalId ?? null,
        data.company,
        data.title,
        data.location,
        data.description,
        data.requirements,
        JSON.stringify(data.keywords),
        data.applyUrl,
        ch,
      ],
    );

    const job = result.rows[0];
    await this.audit.log({ action: 'JOB_IMPORT', entityType: 'job', entityId: job.id, payload: { sourceKey: data.sourceKey } });
    return job;
  }
}

