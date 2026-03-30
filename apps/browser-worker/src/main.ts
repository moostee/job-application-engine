import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import { createDbPool } from './db';
import type { SiteAdapter } from './adapters/adapter';
import { runAssistedSession } from './runner/session-runner';
import { MockCareerSiteAdapter } from './adapters/mock-career-site';

const adapters: SiteAdapter[] = [MockCareerSiteAdapter];

async function main() {
  const connection = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
    maxRetriesPerRequest: null,
  });

  const queue = new Queue('jac-browser', { connection });
  const worker = new Worker(
    'jac-browser',
    async (job) => {
      if (job.name !== 'run-session') return { skipped: true };

      const db = createDbPool();
      try {
        const adapterKey = (job.data as any)?.adapterKey as string;
        const adapter = adapters.find((a) => a.key === adapterKey);
        if (!adapter) throw new Error(`Unknown adapterKey: ${adapterKey}`);

        return await runAssistedSession({
          db,
          adapter,
          input: {
            sessionId: (job.data as any).sessionId,
            url: (job.data as any).url,
            adapterKey,
          },
        });
      } finally {
        await db.end();
      }
    },
    { connection },
  );

  process.on('SIGINT', async () => {
    await worker.close();
    await queue.close();
    await connection.quit();
    process.exit(0);
  });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});

