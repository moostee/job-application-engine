import type { PolicyDecision } from '@jac/shared';

export type BrowserAction = 'NAVIGATE' | 'PREFILL' | 'UPLOAD' | 'SUBMIT';

export function decidePolicy(params: {
  assistedMode: string | null;
  submissionMode: string | null;
  action: BrowserAction;
}): PolicyDecision {
  const assistedMode = params.assistedMode ?? 'PROHIBITED';
  const submissionMode = params.submissionMode ?? 'PROHIBITED';

  if (params.action === 'NAVIGATE') {
    return { decision: 'ALLOW', reasons: ['navigation allowed'], requiredApprovals: [] };
  }

  if (params.action === 'PREFILL') {
    if (assistedMode === 'ALLOWED_PREFILL') {
      return { decision: 'ALLOW_WITH_CHECKPOINT', reasons: ['prefill requires approval'], requiredApprovals: ['APPROVE_PREFILL'] };
    }
    if (assistedMode === 'DISCOVERY_ONLY') {
      return { decision: 'BLOCK', reasons: ['source policy: discovery only'], requiredApprovals: [] };
    }
    return { decision: 'BLOCK', reasons: ['source policy: prohibited'], requiredApprovals: [] };
  }

  if (params.action === 'UPLOAD') {
    if (assistedMode === 'ALLOWED_PREFILL') {
      return { decision: 'ALLOW_WITH_CHECKPOINT', reasons: ['upload requires approval'], requiredApprovals: ['APPROVE_UPLOAD'] };
    }
    return { decision: 'BLOCK', reasons: ['upload not allowed by policy'], requiredApprovals: [] };
  }

  // SUBMIT: always checkpoint + always require approval, and may be blocked by policy.
  if (submissionMode === 'PROHIBITED') {
    return { decision: 'BLOCK', reasons: ['submission prohibited by policy'], requiredApprovals: [] };
  }
  return { decision: 'ALLOW_WITH_CHECKPOINT', reasons: ['submit always requires explicit approval'], requiredApprovals: ['APPROVE_SUBMIT'] };
}

