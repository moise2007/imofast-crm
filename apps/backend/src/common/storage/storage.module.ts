import { Module, Global } from '@nestjs/common';
import { StorageHealthController } from './storage-health.controller.js';
import { StorageService } from './storage.service.js';

@Global()
@Module({
  controllers: [StorageHealthController],
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
