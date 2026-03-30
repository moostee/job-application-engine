import { chromium } from 'playwright';
import type { Pool } from 'pg';
import type { SiteAdapter } from '../adapters/adapter';
import { decidePolicy } from '../policy/policy-guard';

export type RunSessionInput = {
  sessionId: string;
  url: string;
  adapterKey: string;
};

export async function runAssistedSession(params: {
  db: Pool;
  adapter: SiteAdapter;
  input: RunSessionInput;
}) {
  const { db, adapter, input } = params;

  const sessionRes = await db.query(
    `select s.id, s.policy_snapshot_jsonb, a.id as application_id, j.id as job_id, j.apply_url, js.key as source_key
     from application_sessions s
     join applications a on a.id = s.application_id
     join jobs j on j.id = a.job_id
     join job_sources js on js.id = j.job_source_id
     where s.id = $1`,
    [input.sessionId],
  );
  if (!sessionRes.rows[0]) throw new Error('Session not found');

  const policy = sessionRes.rows[0].policy_snapshot_jsonb ?? null;

  await recordStep(db, input.sessionId, 'NAVIGATE', input.url, { adapterKey: adapter.key });

  const headless = (process.env.PLAYWRIGHT_HEADLESS ?? 'true').toLowerCase() !== 'false';
  const browser = await chromium.launch({ headless });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await page.goto(input.url, { waitUntil: 'domcontentloaded' });

    const detected = await adapter.detectForm(page);
    await recordStep(db, input.sessionId, 'DETECT_FORM', null, { detected });

    const prefillDecision = decidePolicy({
      assistedMode: policy?.assisted_mode ?? null,
      submissionMode: policy?.submission_mode ?? null,
      action: 'PREFILL',
    });

    if (prefillDecision.decision === 'BLOCK') {
      await pauseWithCheckpoint(db, input.sessionId, {
        kind: 'POLICY_BLOCK',
        action: 'PREFILL',
        reasons: prefillDecision.reasons,
      });
      return { status: 'PAUSED', reason: 'policy_block' };
    }

    // We purposely STOP here for MVP: require explicit approval before applying any prefill.
    await pauseWithCheckpoint(db, input.sessionId, {
      kind: 'HUMAN_REVIEW_REQUIRED',
      action: 'PREFILL',
      requiredApprovals: prefillDecision.requiredApprovals,
      fields: detected.fields,
    });
    return { status: 'PAUSED', reason: 'awaiting_approval' };
  } finally {
    await context.close().catch(() => undefined);
    await browser.close().catch(() => undefined);
  }
}

async function recordStep(db: Pool, sessionId: string, kind: string, target: string | null, data: unknown) {
  const idxRes = await db.query(`select coalesce(max(step_idx), -1) as m from application_steps where session_id = $1`, [
    sessionId,
  ]);
  const nextIdx = Number(idxRes.rows[0]?.m ?? -1) + 1;
  await db.query(
    `insert into application_steps(session_id, step_idx, kind, target, data_jsonb)
     values ($1,$2,$3,$4,$5::jsonb)`,
    [sessionId, nextIdx, kind, target, JSON.stringify(data ?? {})],
  );
}

async function pauseWithCheckpoint(db: Pool, sessionId: string, checkpoint: unknown) {
  await db.query(`update application_sessions set status = 'PAUSED', checkpoints_jsonb = checkpoints_jsonb || $2::jsonb where id = $1`, [
    sessionId,
    JSON.stringify([checkpoint]),
  ]);
}

