import { Injectable } from '@nestjs/common';
import { DbService } from '../db/db.service';

export type AuditAction =
  | 'APPROVE_PREFILL'
  | 'APPROVE_UPLOAD'
  | 'APPROVE_SUBMIT'
  | 'AUTH_REGISTER'
  | 'AUTH_LOGIN'
  | 'JOB_IMPORT'
  | 'ASSET_GENERATE'
  | 'SESSION_START';

@Injectable()
export class AuditService {
  constructor(private readonly db: DbService) {}

  async log(params: {
    userId?: string | null;
    action: AuditAction;
    entityType: string;
    entityId?: string | null;
    payload?: unknown;
    approvedAt?: Date | null;
    approvalMethod?: string | null;
  }) {
    const {
      userId = null,
      action,
      entityType,
      entityId = null,
      payload = {},
      approvedAt = null,
      approvalMethod = null,
    } = params;

    await this.db.pool.query(
      `insert into audit_logs(user_id, action, entity_type, entity_id, payload_jsonb, approved_at, approval_method)
       values ($1,$2,$3,$4,$5::jsonb,$6,$7)`,
      [userId, action, entityType, entityId, JSON.stringify(payload), approvedAt, approvalMethod],
    );
  }
}

