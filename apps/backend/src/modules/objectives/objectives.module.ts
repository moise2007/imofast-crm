import { WeeklyPlansService } from '../weekly-plans/weekly-plans.service.js';
import { WeeklyPlansController } from '../weekly-plans/weekly-plans.controller.js';
import { Module } from '@nestjs/common';
import { ObjectivesService } from './objectives.service.js';
import { ObjectivesController } from './objectives.controller.js';
import { StorageModule } from '../../common/storage/storage.module.js';
import { CallsModule } from '../calls/calls.module.js';
import { ProspectsModule } from '../prospects/prospects.module.js';
import { PropertiesModule } from '../properties/properties.module.js';
import { AppointmentsModule } from '../appointments/appointments.module.js';

@Module({
  imports: [
    StorageModule,
    CallsModule,
    ProspectsModule,
    PropertiesModule,
    AppointmentsModule,
  ],
  controllers: [ObjectivesController, WeeklyPlansController],
  providers: [ObjectivesService, WeeklyPlansService],
  exports: [ObjectivesService],
})
export class ObjectivesModule {}
