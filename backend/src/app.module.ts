import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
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
import { CronModule } from './cron/cron.module';
import { InvitesModule } from './invites/invites.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // On Vercel there is no always-on process, so Vercel Cron calls /api/cron/* instead (see vercel.json)
    ...(process.env.VERCEL ? [] : [ScheduleModule.forRoot()]),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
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
    CronModule,
    InvitesModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
