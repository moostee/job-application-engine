import { scoreJob } from './scoring';

describe('scoreJob', () => {
  it('returns a score in [0,1] with explanations', () => {
    const profile: any = {
      summary: '',
      skills: ['typescript', 'nestjs', 'postgres'],
      techStack: ['node.js', 'redis'],
      yearsExperience: 10,
      achievements: [],
      keywords: ['bullmq', 'playwright'],
      preferences: {
        roleTitles: ['Backend Engineer', 'Fullstack Engineer'],
        seniority: ['senior', 'staff'],
        locations: ['San Francisco'],
        remotePreference: 'remote',
      },
      exclusions: { companies: [], keywords: [] },
    };

    const job: any = {
      sourceKey: 'manual',
      company: 'Acme',
      title: 'Senior Backend Engineer',
      location: 'Remote - US',
      employmentType: '',
      seniority: 'senior',
      applyUrl: 'https://example.com/apply',
      description: 'We use TypeScript, NestJS, Postgres, Redis.',
      requirements: 'Experience with Node.js',
      keywords: ['typescript', 'nestjs', 'postgres', 'redis'],
    };

    const res = scoreJob(profile, job);
    expect(res.fitScore).toBeGreaterThanOrEqual(0);
    expect(res.fitScore).toBeLessThanOrEqual(1);
    expect(res.explanation.length).toBeGreaterThan(0);
  });
});

