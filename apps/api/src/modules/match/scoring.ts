import type { Job, Profile } from '@jac/shared';
import { JobMatchSchema } from '@jac/shared';

function normalizeTokens(s: string): Set<string> {
  return new Set(
    s
      .toLowerCase()
      .split(/[^a-z0-9+.#]+/g)
      .map((t) => t.trim())
      .filter(Boolean),
  );
}

function jaccard(a: Set<string>, b: Set<string>) {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const t of a) if (b.has(t)) intersection++;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function scoreJob(profile: Profile, job: Job) {
  const titleTokens = normalizeTokens(job.title);
  const desiredTitleTokens = normalizeTokens(profile.preferences.roleTitles.join(' '));
  const titleMatch = Math.max(jaccard(titleTokens, desiredTitleTokens), 0);

  const profileSkills = normalizeTokens([...profile.skills, ...profile.techStack, ...profile.keywords].join(' '));
  const jobTokens = normalizeTokens([job.description ?? '', job.requirements ?? '', ...(job.keywords ?? [])].join(' '));
  const skillOverlap = jaccard(profileSkills, jobTokens);

  const seniorityFit = profile.preferences.seniority.length === 0 ? 0.5 : 0.5;
  const locationFit =
    profile.preferences.remotePreference === 'remote'
      ? /remote/i.test(job.location ?? '') || /remote/i.test(job.description ?? '')
        ? 1
        : 0.4
      : profile.preferences.locations.length === 0
        ? 0.6
        : profile.preferences.locations.some((l) => (job.location ?? '').toLowerCase().includes(l.toLowerCase()))
          ? 1
          : 0.3;

  const compensationFit = 0.5;

  const breakdown = { titleMatch, skillOverlap, seniorityFit, locationFit, compensationFit };
  const fitScore =
    0.25 * breakdown.titleMatch +
    0.35 * breakdown.skillOverlap +
    0.15 * breakdown.seniorityFit +
    0.15 * breakdown.locationFit +
    0.1 * breakdown.compensationFit;

  const explanation: string[] = [];
  explanation.push(`Title alignment: ${(breakdown.titleMatch * 100).toFixed(0)}%`);
  explanation.push(`Skill overlap: ${(breakdown.skillOverlap * 100).toFixed(0)}%`);
  explanation.push(`Location fit: ${(breakdown.locationFit * 100).toFixed(0)}%`);

  return JobMatchSchema.parse({
    fitScore: Math.max(0, Math.min(1, fitScore)),
    breakdown,
    explanation,
  });
}

