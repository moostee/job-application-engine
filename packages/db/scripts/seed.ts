import { config as dotenvConfig } from 'dotenv';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

loadEnv();

async function main() {
  // Seed data will be added once schema exists.
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});

function loadEnv() {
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

