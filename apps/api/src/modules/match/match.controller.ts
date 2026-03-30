import { Controller, Get, Param, Post, Req } from '@nestjs/common';
import { DbService } from '../db/db.service';
import { UseAuth } from '../auth/use-auth.decorator';
import { AuthenticatedRequest } from '../auth/auth.types';
import { ProfileSchema, JobSchema } from '@jac/shared';
import { scoreJob } from './scoring';

@Controller('/jobs/:jobId/match')
@UseAuth()
export class MatchController {
  constructor(private readonly db: DbService) {}

  @Post()
  async compute(@Req() req: AuthenticatedRequest, @Param('jobId') jobId: string) {
    const profileRow = await this.db.pool.query(
      `select * from profiles where user_id = $1 order by version desc limit 1`,
      [req.user.sub],
    );
    if (!profileRow.rows[0]) throw new Error('No profile found. Create one first.');

    const jobRow = await this.db.pool.query(
      `select j.*, js.key as source_key
       from jobs j join job_sources js on js.id = j.job_source_id
       where j.id = $1`,
      [jobId],
    );
    if (!jobRow.rows[0]) throw new Error('Job not found');

    const profile = ProfileSchema.parse(profileRow.rows[0].data_jsonb);
    const job = JobSchema.parse({
      sourceKey: jobRow.rows[0].source_key,
      externalId: jobRow.rows[0].external_id ?? undefined,
      company: jobRow.rows[0].company,
      title: jobRow.rows[0].title,
      location: jobRow.rows[0].location,
      employmentType: jobRow.rows[0].employment_type,
      seniority: jobRow.rows[0].seniority,
      compensation: jobRow.rows[0].compensation_jsonb ?? undefined,
      description: jobRow.rows[0].description,
      requirements: jobRow.rows[0].requirements,
      keywords: jobRow.rows[0].keywords_jsonb ?? [],
      applyUrl: jobRow.rows[0].apply_url,
      discoveredAt: jobRow.rows[0].discovered_at?.toISOString?.() ?? undefined,
    });

    const match = scoreJob(profile, job);

    const stored = await this.db.pool.query(
      `insert into job_matches(job_id, profile_id, fit_score, score_breakdown_jsonb, explanation_jsonb)
       values ($1,$2,$3,$4::jsonb,$5::jsonb)
       on conflict (job_id, profile_id)
       do update set fit_score = excluded.fit_score,
                     score_breakdown_jsonb = excluded.score_breakdown_jsonb,
                     explanation_jsonb = excluded.explanation_jsonb,
                     created_at = now()
       returning *`,
      [
        jobId,
        profileRow.rows[0].id,
        match.fitScore,
        JSON.stringify(match.breakdown),
        JSON.stringify(match.explanation),
      ],
    );

    return stored.rows[0];
  }

  @Get()
  async getLatest(@Req() req: AuthenticatedRequest, @Param('jobId') jobId: string) {
    const profileRow = await this.db.pool.query(
      `select id from profiles where user_id = $1 order by version desc limit 1`,
      [req.user.sub],
    );
    if (!profileRow.rows[0]) return null;
    const res = await this.db.pool.query(
      `select * from job_matches where job_id = $1 and profile_id = $2`,
      [jobId, profileRow.rows[0].id],
    );
    return res.rows[0] ?? null;
  }
}

