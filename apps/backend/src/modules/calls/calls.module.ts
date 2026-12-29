import { Module } from '@nestjs/common';
import { CallsService } from './calls.service.js';
import { CallsController } from './calls.controller.js';
import { StorageModule } from '../../common/storage/storage.module.js';
import { ProspectsModule } from '../prospects/prospects.module.js';

@Module({
  imports: [StorageModule, ProspectsModule],
  controllers: [CallsController],
  providers: [CallsService],
  exports: [CallsService],
})
export class CallsModule {}
