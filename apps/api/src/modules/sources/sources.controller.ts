import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { z } from 'zod';
import { DbService } from '../db/db.service';
import { UseAuth } from '../auth/use-auth.decorator';
import { SourcePolicySchema } from '@jac/shared';

const CreateSourceSchema = z.object({
  key: z.string().min(1),
  name: z.string().min(1),
  type: z.string().min(1),
  baseUrl: z.string().url().optional(),
});

@Controller('/sources')
@UseAuth()
export class SourcesController {
  constructor(private readonly db: DbService) {}

  @Get()
  async list() {
    const sources = await this.db.pool.query(`select * from job_sources order by created_at desc`);
    const policies = await this.db.pool.query(`select * from source_policies`);
    const policyBySource = new Map<string, any>(
      (policies.rows as any[]).map((p) => [String(p.job_source_id), p]),
    );
    return {
      items: (sources.rows as any[]).map((s) => ({ ...s, policy: policyBySource.get(String(s.id)) ?? null })),
    };
  }

  @Post()
  async create(@Body() body: unknown) {
    const data = CreateSourceSchema.parse(body);
    const result = await this.db.pool.query(
      `insert into job_sources(key, name, type, base_url)
       values ($1,$2,$3,$4)
       returning *`,
      [data.key, data.name, data.type, data.baseUrl ?? null],
    );
    return result.rows[0];
  }

  @Put('/:id/policy')
  async upsertPolicy(@Param('id') id: string, @Body() body: unknown) {
    const data = SourcePolicySchema.parse(body);
    const result = await this.db.pool.query(
      `insert into source_policies(job_source_id, discovery_mode, assisted_mode, submission_mode, notes)
       values ($1,$2,$3,$4,$5)
       on conflict (job_source_id)
       do update set discovery_mode = excluded.discovery_mode,
                     assisted_mode = excluded.assisted_mode,
                     submission_mode = excluded.submission_mode,
                     notes = excluded.notes,
                     updated_at = now()
       returning *`,
      [id, data.discoveryMode, data.assistedMode, data.submissionMode, data.notes],
    );
    return result.rows[0];
  }
}

