import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { z } from 'zod';
import { DbService } from '../db/db.service';
import { UseAuth } from '../auth/use-auth.decorator';
import { AuthenticatedRequest } from '../auth/auth.types';
import { createHash } from 'node:crypto';

const CreateDocumentStubSchema = z.object({
  kind: z.string().min(1),
  filename: z.string().min(1),
  contentBase64: z.string().min(1),
  contentType: z.string().default('application/octet-stream'),
});

@Controller('/documents')
@UseAuth()
export class DocumentsController {
  constructor(private readonly db: DbService) {}

  @Get()
  async list(@Req() req: AuthenticatedRequest) {
    const result = await this.db.pool.query(
      `select * from documents where user_id = $1 order by created_at desc`,
      [req.user.sub],
    );
    return { items: result.rows };
  }

  @Get('/:id')
  async get(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    const result = await this.db.pool.query(`select * from documents where id = $1 and user_id = $2`, [
      id,
      req.user.sub,
    ]);
    return result.rows[0] ?? null;
  }

  @Post('/upload')
  async uploadStub(@Req() req: AuthenticatedRequest, @Body() body: unknown) {
    const data = CreateDocumentStubSchema.parse(body);
    const bytes = Buffer.from(data.contentBase64, 'base64');
    const sha256 = createHash('sha256').update(bytes).digest('hex');

    const current = await this.db.pool.query(
      `select coalesce(max(version), 0) as v from documents where user_id = $1 and kind = $2`,
      [req.user.sub, data.kind],
    );
    const nextVersion = Number(current.rows[0]?.v ?? 0) + 1;

    const storageKey = `${req.user.sub}/${data.kind}/v${nextVersion}/${data.filename}`;

    const result = await this.db.pool.query(
      `insert into documents(user_id, kind, version, storage_key, sha256, metadata_jsonb)
       values ($1,$2,$3,$4,$5,$6::jsonb)
       returning *`,
      [
        req.user.sub,
        data.kind,
        nextVersion,
        storageKey,
        sha256,
        JSON.stringify({ filename: data.filename, contentType: data.contentType, sizeBytes: bytes.length }),
      ],
    );

    // Actual bytes are stored via @jac/storage in later milestones.
    return result.rows[0];
  }
}

