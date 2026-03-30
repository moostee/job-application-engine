import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';
import { DbModule } from '../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { SourcesModule } from '../sources/sources.module';
import { JobsModule } from '../jobs/jobs.module';
import { MatchModule } from '../match/match.module';
import { ApplicationsModule } from '../applications/applications.module';
import { SessionsModule } from '../sessions/sessions.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { DocumentsModule } from '../documents/documents.module';
import { AssetsModule } from '../assets/assets.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DbModule,
    AuditModule,
    AuthModule,
    SourcesModule,
    JobsModule,
    MatchModule,
    ApplicationsModule,
    SessionsModule,
    ProfilesModule,
    DocumentsModule,
    AssetsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}

