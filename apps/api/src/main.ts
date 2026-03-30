import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module';
import pinoHttp from 'pino-http';
import { ZodExceptionFilter } from './filters/zod-exception.filter';
import { loadEnv } from './env';

async function bootstrap() {
  loadEnv();
  const app = await NestFactory.create(AppModule, { cors: true });
  app.use(
    pinoHttp({
      redact: ['req.headers.authorization'],
    }),
  );
  app.useGlobalFilters(new ZodExceptionFilter());
  await app.listen(process.env.PORT ? Number(process.env.PORT) : 3001);
}

bootstrap();

