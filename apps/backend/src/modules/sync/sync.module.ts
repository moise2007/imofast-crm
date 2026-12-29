import { Module } from '@nestjs/common';
import { StorageModule } from '../../common/storage/storage.module.js';
import { SyncController } from './sync.controller.js';
import { SyncService } from './sync.service.js';
@Module({
  imports: [StorageModule],
  controllers: [SyncController],
  providers: [SyncService],
})
export class SyncModule {}
