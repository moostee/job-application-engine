import { z } from 'zod';

export const MatchBreakdownSchema = z.object({
  titleMatch: z.number().min(0).max(1),
  skillOverlap: z.number().min(0).max(1),
  seniorityFit: z.number().min(0).max(1),
  locationFit: z.number().min(0).max(1),
  compensationFit: z.number().min(0).max(1),
});

export const JobMatchSchema = z.object({
  fitScore: z.number().min(0).max(1),
  breakdown: MatchBreakdownSchema,
  explanation: z.array(z.string()).default([]),
});

export type JobMatch = z.infer<typeof JobMatchSchema>;

