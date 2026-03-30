import { z } from 'zod';

export const JobCompensationSchema = z
  .object({
    currency: z.string().default('USD'),
    min: z.number().optional(),
    max: z.number().optional(),
    period: z.enum(['year', 'month', 'hour']).default('year'),
  })
  .partial();

export const JobSchema = z.object({
  sourceKey: z.string().min(1),
  externalId: z.string().min(1).optional(),
  company: z.string().min(1),
  title: z.string().min(1),
  location: z.string().default(''),
  employmentType: z.string().default(''),
  seniority: z.string().default(''),
  compensation: JobCompensationSchema.optional(),
  description: z.string().default(''),
  requirements: z.string().default(''),
  keywords: z.array(z.string().min(1)).default([]),
  applyUrl: z.string().url(),
  discoveredAt: z.string().optional(),
});

export type Job = z.infer<typeof JobSchema>;

