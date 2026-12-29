import { Module } from '@nestjs/common';
import { DashboardService } from './dashboard.service.js';
import { DashboardController } from './dashboard.controller.js';
import { StorageModule } from '../../common/storage/storage.module.js';
import { ProspectsModule } from '../prospects/prospects.module.js';
import { PropertiesModule } from '../properties/properties.module.js';
import { CallsModule } from '../calls/calls.module.js';
import { AppointmentsModule } from '../appointments/appointments.module.js';
import { CommissionsModule } from '../commissions/commissions.module.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [
    StorageModule,
    ProspectsModule,
    PropertiesModule,
    CallsModule,
    AppointmentsModule,
    CommissionsModule,
    UsersModule,
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
  exports: [DashboardService],
})
export class DashboardModule {}