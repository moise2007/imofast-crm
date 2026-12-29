import { ProspectStatisticsService } from './prospect-statistics.service.js';
import { Module } from '@nestjs/common';
import { ProspectsService } from './prospects.service.js';
import { ProspectsController } from './prospects.controller.js';
import { StorageModule } from '../../common/storage/storage.module.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [StorageModule, UsersModule],
  controllers: [ProspectsController],
  providers: [
    ProspectsService,
    ProspectStatisticsService,
  ],
  exports: [ProspectsService],
})
export class ProspectsModule {}