import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join, resolve } from 'path';
import { DatabaseModule } from './database.module';
import { AuthModule } from './auth/auth.module';
import { MetaModule } from './meta/meta.module';
import { JobsModule } from './jobs/jobs.module';
import { CompaniesModule } from './companies/companies.module';
import { ProfileModule } from './profile/profile.module';
import { ApplicationsModule } from './applications/applications.module';
import { AlertsModule } from './alerts/alerts.module';
import { PaymentsModule } from './payments/payments.module';
import { AdminModule } from './admin/admin.module';
import { UPLOAD_DIR } from './common/upload';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    // Only company logos are public. CVs are served through authenticated endpoints.
    ServeStaticModule.forRoot({
      rootPath: join(resolve(UPLOAD_DIR), 'logos'),
      serveRoot: '/uploads/logos',
      serveStaticOptions: { index: false },
    }),
    DatabaseModule,
    AuthModule,
    MetaModule,
    JobsModule,
    CompaniesModule,
    ProfileModule,
    ApplicationsModule,
    AlertsModule,
    PaymentsModule,
    AdminModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
