import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './modules/worker/worker.module';

async function bootstrap() {
  await NestFactory.createApplicationContext(WorkerModule);
  // Intentionally no HTTP server. This process runs background jobs.
}

bootstrap();

