import { SyncModule } from './modules/sync/sync.module.js';
import { ProspectFollowupModule } from './modules/prospect-followup/prospect-followup.module.js';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { ProspectsModule } from './modules/prospects/prospects.module.js';
import { PropertiesModule } from './modules/properties/properties.module.js';
import { CallsModule } from './modules/calls/calls.module.js';
import { AppointmentsModule } from './modules/appointments/appointments.module.js';
import { CalendarModule } from './modules/calendar/calendar.module.js';
import { ObjectivesModule } from './modules/objectives/objectives.module.js';
import { CommissionsModule } from './modules/commissions/commissions.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { StatisticsModule } from './modules/statistics/statistics.module.js';
import { SettingsModule } from './modules/settings/settings.module.js';
import { BackupModule } from './modules/backup/backup.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'backend',
    }),
    AuthModule,
    SyncModule,
    UsersModule,
    ProspectsModule,
    ProspectFollowupModule,
    PropertiesModule,
    CallsModule,
    AppointmentsModule,
    CalendarModule,
    ObjectivesModule,
    CommissionsModule,
    DashboardModule,
    StatisticsModule,
    SettingsModule,
    BackupModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
