import { Module, OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { Pool } from 'pg';
import { JobSchema, ProfileSchema } from '@jac/shared';

@Module({})
export class QueueModule implements OnModuleDestroy {
  private readonly connection = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
    maxRetriesPerRequest: null,
  });

  private readonly db = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  private readonly ingestQueue = new Queue('jac-ingest', { connection: this.connection });
  private readonly enrichQueue = new Queue('jac-enrich', { connection: this.connection });
  private readonly matchQueue = new Queue('jac-match', { connection: this.connection });
  private readonly assetsQueue = new Queue('jac-assets', { connection: this.connection });

  private readonly ingestWorker = new Worker(
    'jac-ingest',
    async (job) => {
      // Discovery from allowed sources is added as adapters later.
      return { ok: true, name: job.name };
    },
    { connection: this.connection, concurrency: 2 },
  );

  private readonly enrichWorker = new Worker(
    'jac-enrich',
    async (job) => {
      // Keyword extraction can be added via AI layer later.
      return { ok: true, name: job.name };
    },
    { connection: this.connection, concurrency: 2 },
  );

  private readonly matchWorker = new Worker(
    'jac-match',
    async (job) => {
      if (job.name !== 'compute-match') return { skipped: true };
      const { jobId, profileId } = job.data as { jobId: string; profileId: string };

      const profileRes = await this.db.query(`select id, data_jsonb from profiles where id = $1`, [profileId]);
      const jobRes = await this.db.query(
        `select j.*, js.key as source_key
         from jobs j join job_sources js on js.id = j.job_source_id
         where j.id = $1`,
        [jobId],
      );
      if (!profileRes.rows[0] || !jobRes.rows[0]) throw new Error('Missing job/profile');

      const profile = ProfileSchema.parse(profileRes.rows[0].data_jsonb);
      const jobObj = JobSchema.parse({
        sourceKey: jobRes.rows[0].source_key,
        externalId: jobRes.rows[0].external_id ?? undefined,
        company: jobRes.rows[0].company,
        title: jobRes.rows[0].title,
        location: jobRes.rows[0].location,
        employmentType: jobRes.rows[0].employment_type,
        seniority: jobRes.rows[0].seniority,
        compensation: jobRes.rows[0].compensation_jsonb ?? undefined,
        description: jobRes.rows[0].description,
        requirements: jobRes.rows[0].requirements,
        keywords: jobRes.rows[0].keywords_jsonb ?? [],
        applyUrl: jobRes.rows[0].apply_url,
      });

      const normalizeTokens = (s: string): Set<string> =>
        new Set(
          s
            .toLowerCase()
            .split(/[^a-z0-9+.#]+/g)
            .map((t) => t.trim())
            .filter(Boolean),
        );
      const jaccard = (a: Set<string>, b: Set<string>) => {
        if (a.size === 0 && b.size === 0) return 0;
        let intersection = 0;
        for (const t of a) if (b.has(t)) intersection++;
        const union = a.size + b.size - intersection;
        return union === 0 ? 0 : intersection / union;
      };

      const titleMatch = jaccard(normalizeTokens(jobObj.title), normalizeTokens(profile.preferences.roleTitles.join(' ')));
      const profileSkills = normalizeTokens([...profile.skills, ...profile.techStack, ...profile.keywords].join(' '));
      const jobTokens = normalizeTokens([jobObj.description ?? '', jobObj.requirements ?? '', ...jobObj.keywords].join(' '));
      const skillOverlap = jaccard(profileSkills, jobTokens);
      const seniorityFit = 0.5;
      const locationFit =
        profile.preferences.remotePreference === 'remote'
          ? /remote/i.test(jobObj.location ?? '') || /remote/i.test(jobObj.description ?? '')
            ? 1
            : 0.4
          : 0.6;
      const compensationFit = 0.5;
      const breakdown = { titleMatch, skillOverlap, seniorityFit, locationFit, compensationFit };
      const fitScore =
        0.25 * breakdown.titleMatch +
        0.35 * breakdown.skillOverlap +
        0.15 * breakdown.seniorityFit +
        0.15 * breakdown.locationFit +
        0.1 * breakdown.compensationFit;

      const explanation = [
        `Title alignment: ${(breakdown.titleMatch * 100).toFixed(0)}%`,
        `Skill overlap: ${(breakdown.skillOverlap * 100).toFixed(0)}%`,
        `Location fit: ${(breakdown.locationFit * 100).toFixed(0)}%`,
      ];

      await this.db.query(
        `insert into job_matches(job_id, profile_id, fit_score, score_breakdown_jsonb, explanation_jsonb)
         values ($1,$2,$3,$4::jsonb,$5::jsonb)
         on conflict (job_id, profile_id)
         do update set fit_score = excluded.fit_score,
                       score_breakdown_jsonb = excluded.score_breakdown_jsonb,
                       explanation_jsonb = excluded.explanation_jsonb,
                       created_at = now()`,
        [jobId, profileId, Math.max(0, Math.min(1, fitScore)), JSON.stringify(breakdown), JSON.stringify(explanation)],
      );

      return { ok: true, fitScore };
    },
    { connection: this.connection, concurrency: 2 },
  );

  private readonly assetsWorker = new Worker(
    'jac-assets',
    async (job) => {
      // Doc tailoring is added via AI layer later.
      return { ok: true, name: job.name };
    },
    { connection: this.connection, concurrency: 1 },
  );

  async onModuleDestroy() {
    await this.ingestWorker.close();
    await this.enrichWorker.close();
    await this.matchWorker.close();
    await this.assetsWorker.close();

    await this.ingestQueue.close();
    await this.enrichQueue.close();
    await this.matchQueue.close();
    await this.assetsQueue.close();

    await this.db.end();
    await this.connection.quit();
  }
}

