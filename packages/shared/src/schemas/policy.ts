import { z } from 'zod';

export const DiscoveryModeSchema = z.enum(['API', 'RSS', 'MANUAL_LINK', 'EMAIL_IMPORT']);
export type DiscoveryMode = z.infer<typeof DiscoveryModeSchema>;

export const AssistedModeSchema = z.enum(['ALLOWED_PREFILL', 'DISCOVERY_ONLY', 'PROHIBITED']);
export type AssistedMode = z.infer<typeof AssistedModeSchema>;

export const SubmissionModeSchema = z.enum(['OFFICIAL_API_ONLY', 'MANUAL_ONLY', 'PROHIBITED']);
export type SubmissionMode = z.infer<typeof SubmissionModeSchema>;

export const SourcePolicySchema = z.object({
  discoveryMode: DiscoveryModeSchema,
  assistedMode: AssistedModeSchema,
  submissionMode: SubmissionModeSchema,
  notes: z.string().default(''),
});

export type SourcePolicy = z.infer<typeof SourcePolicySchema>;

export const PolicyDecisionSchema = z.object({
  decision: z.enum(['ALLOW', 'ALLOW_WITH_CHECKPOINT', 'BLOCK']),
  reasons: z.array(z.string()).default([]),
  requiredApprovals: z.array(z.enum(['APPROVE_PREFILL', 'APPROVE_UPLOAD', 'APPROVE_SUBMIT'])).default([]),
});

export type PolicyDecision = z.infer<typeof PolicyDecisionSchema>;

