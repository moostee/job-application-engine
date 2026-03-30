import { Client } from 'pg';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { config as dotenvConfig } from 'dotenv';
import { existsSync } from 'node:fs';

loadEnv();

async function ensureMigrationsTable(client: Client) {
  await client.query(`
    create table if not exists schema_migrations (
      id text primary key,
      applied_at timestamptz not null default now()
    )
  `);
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      `DATABASE_URL is required. Expected it in environment or .env. Tried cwd=${process.cwd()}`,
    );
  }

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  try {
    await ensureMigrationsTable(client);

    const migrationsDir = join(__dirname, '..', 'sql');
    const entries = await readdir(migrationsDir, { withFileTypes: true });
    const files = entries
      .filter((e) => e.isFile() && e.name.endsWith('.sql'))
      .map((e) => e.name)
      .sort();

    for (const file of files) {
      const id = file;
      const already = await client.query('select 1 from schema_migrations where id = $1', [id]);
      if (already.rowCount && already.rowCount > 0) continue;

      const sqlPath = join(migrationsDir, file);
      const sql = await readFile(sqlPath, 'utf8');

      await client.query('begin');
      try {
        await client.query(sql);
        await client.query('insert into schema_migrations(id) values($1)', [id]);
        await client.query('commit');
        // eslint-disable-next-line no-console
        console.log(`applied ${id}`);
      } catch (err) {
        await client.query('rollback');
        throw err;
      }
    }
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});

function loadEnv() {
  // Prefer explicit env; otherwise attempt to load .env from repo root.
  const candidates = [
    join(process.cwd(), '.env'),
    join(__dirname, '..', '..', '..', '.env'),
  ];
  for (const p of candidates) {
    if (existsSync(p)) {
      dotenvConfig({ path: p });
      return;
    }
  }
}

