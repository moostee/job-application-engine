import { config as dotenvConfig } from 'dotenv';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export function loadEnv() {
  const candidates = [join(process.cwd(), '.env'), join(__dirname, '..', '..', '..', '.env')];
  for (const p of candidates) {
    if (existsSync(p)) {
      dotenvConfig({ path: p });
      return;
    }
  }
}

