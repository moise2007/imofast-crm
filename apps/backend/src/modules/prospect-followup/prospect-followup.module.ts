import { Module } from '@nestjs/common';
import { ProspectsModule } from '../prospects/prospects.module.js';
import { CallsModule } from '../calls/calls.module.js';
import { CalendarModule } from '../calendar/calendar.module.js';
import { AppointmentsModule } from '../appointments/appointments.module.js';
import { ProspectFollowupController } from './prospect-followup.controller.js';
import { ProspectFollowupService } from './prospect-followup.service.js';
@Module({
  imports: [ProspectsModule, CallsModule, CalendarModule, AppointmentsModule],
  controllers: [ProspectFollowupController],
  providers: [ProspectFollowupService],
})
export class ProspectFollowupModule {}
