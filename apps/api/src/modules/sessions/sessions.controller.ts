import { Body, Controller, Param, Post, Req } from '@nestjs/common';
import { z } from 'zod';
import { DbService } from '../db/db.service';
import { UseAuth } from '../auth/use-auth.decorator';
import { AuthenticatedRequest } from '../auth/auth.types';
import { AuditService } from '../audit/audit.service';

const ApproveSchema = z.object({
  action: z.enum(['APPROVE_PREFILL', 'APPROVE_UPLOAD', 'APPROVE_SUBMIT']),
  method: z.enum(['ui_click', 'api']).default('ui_click'),
  details: z.record(z.any()).default({}),
});

@Controller()
@UseAuth()
export class SessionsController {
  constructor(
    private readonly db: DbService,
    private readonly audit: AuditService,
  ) {}

  @Post('/applications/:applicationId/sessions')
  async start(@Req() req: AuthenticatedRequest, @Param('applicationId') applicationId: string) {
    const appRow = await this.db.pool.query(
      `select a.id, a.user_id, j.job_source_id
       from applications a
       join jobs j on j.id = a.job_id
       where a.id = $1 and a.user_id = $2`,
      [applicationId, req.user.sub],
    );
    if (!appRow.rows[0]) throw new Error('Application not found');

    const policy = await this.db.pool.query(
      `select sp.* from source_policies sp where sp.job_source_id = $1`,
      [appRow.rows[0].job_source_id],
    );

    const session = await this.db.pool.query(
      `insert into application_sessions(application_id, status, policy_snapshot_jsonb)
       values ($1,'RUNNING',$2::jsonb)
       returning *`,
      [applicationId, JSON.stringify(policy.rows[0] ?? null)],
    );

    await this.audit.log({
      userId: req.user.sub,
      action: 'SESSION_START',
      entityType: 'application_session',
      entityId: session.rows[0].id,
      payload: { applicationId },
    });

    return session.rows[0];
  }

  @Post('/sessions/:sessionId/approve')
  async approve(@Req() req: AuthenticatedRequest, @Param('sessionId') sessionId: string, @Body() body: unknown) {
    const data = ApproveSchema.parse(body);

    const sessionRow = await this.db.pool.query(
      `select s.id, a.user_id
       from application_sessions s
       join applications a on a.id = s.application_id
       where s.id = $1 and a.user_id = $2`,
      [sessionId, req.user.sub],
    );
    if (!sessionRow.rows[0]) throw new Error('Session not found');

    const checkpoint = { action: data.action, approvedAt: new Date().toISOString(), method: data.method, details: data.details };

    await this.db.pool.query(
      `update application_sessions
       set checkpoints_jsonb = checkpoints_jsonb || $2::jsonb
       where id = $1`,
      [sessionId, JSON.stringify([checkpoint])],
    );

    await this.audit.log({
      userId: req.user.sub,
      action: data.action,
      entityType: 'application_session',
      entityId: sessionId,
      payload: checkpoint,
      approvedAt: new Date(),
      approvalMethod: data.method,
    });

    return { ok: true };
  }
}

