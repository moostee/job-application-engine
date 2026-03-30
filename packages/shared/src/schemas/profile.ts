import { z } from 'zod';

export const ProfilePreferencesSchema = z.object({
  roleTitles: z.array(z.string().min(1)).default([]),
  seniority: z.array(z.enum(['junior', 'mid', 'senior', 'staff', 'principal', 'lead'])).default([]),
  locations: z.array(z.string().min(1)).default([]),
  remotePreference: z.enum(['remote', 'hybrid', 'onsite', 'any']).default('any'),
  salaryMinUsd: z.number().int().nonnegative().optional(),
  salaryMaxUsd: z.number().int().nonnegative().optional(),
});

export const ProfileSchema = z.object({
  summary: z.string().default(''),
  skills: z.array(z.string().min(1)).default([]),
  techStack: z.array(z.string().min(1)).default([]),
  yearsExperience: z.number().nonnegative().optional(),
  achievements: z.array(z.string().min(1)).default([]),
  keywords: z.array(z.string().min(1)).default([]),
  preferences: ProfilePreferencesSchema,
  exclusions: z
    .object({
      companies: z.array(z.string().min(1)).default([]),
      keywords: z.array(z.string().min(1)).default([]),
    })
    .default({ companies: [], keywords: [] }),
});

export type Profile = z.infer<typeof ProfileSchema>;

