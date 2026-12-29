import { Module } from '@nestjs/common';
import { CommissionsService } from './commissions.service.js';
import { CommissionsController } from './commissions.controller.js';
import { StorageModule } from '../../common/storage/storage.module.js';

@Module({
  imports: [StorageModule],
  controllers: [CommissionsController],
  providers: [CommissionsService],
  exports: [CommissionsService],
})
export class CommissionsModule {}