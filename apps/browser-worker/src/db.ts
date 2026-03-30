import { Pool } from 'pg';

export function createDbPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is required for browser-worker');
  return new Pool({ connectionString });
}

