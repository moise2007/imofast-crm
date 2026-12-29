import { PlanningController } from '../planning/planning.controller.js';
import { Module } from '@nestjs/common';
import { CalendarService } from './calendar.service.js';
import { CalendarController } from './calendar.controller.js';
import { StorageModule } from '../../common/storage/storage.module.js';
import { CallsModule } from '../calls/calls.module.js';
import { AppointmentsModule } from '../appointments/appointments.module.js';
import { CommissionsModule } from '../commissions/commissions.module.js';

@Module({
  imports: [StorageModule, CallsModule, AppointmentsModule, CommissionsModule],
  controllers: [CalendarController, PlanningController],
  providers: [CalendarService],
  exports: [CalendarService],
})
export class CalendarModule {}
