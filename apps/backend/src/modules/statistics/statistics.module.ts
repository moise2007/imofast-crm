import { Module } from '@nestjs/common';
import { StatisticsService } from './statistics.service.js';
import { StatisticsController } from './statistics.controller.js';
import { ProspectsModule } from '../prospects/prospects.module.js';
import { CallsModule } from '../calls/calls.module.js';
import { PropertiesModule } from '../properties/properties.module.js';
import { CommissionsModule } from '../commissions/commissions.module.js';

@Module({
  imports: [ProspectsModule, CallsModule, PropertiesModule, CommissionsModule],
  controllers: [StatisticsController],
  providers: [StatisticsService],
  exports: [StatisticsService],
})
export class StatisticsModule {}