import { Controller, Get, Query } from '@nestjs/common';
import { DbService } from '../db/db.service';

@Controller('/audit')
export class AuditController {
  constructor(private readonly db: DbService) {}

  @Get()
  async list(@Query('limit') limitRaw?: string) {
    const limit = Math.min(Math.max(Number(limitRaw ?? '50') || 50, 1), 200);
    const result = await this.db.pool.query(
      `select id, user_id, action, entity_type, entity_id, payload_jsonb, created_at, approved_at, approval_method
       from audit_logs
       order by created_at desc
       limit $1`,
      [limit],
    );
    return { items: result.rows };
  }
}

