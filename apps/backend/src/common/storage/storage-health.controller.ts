import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { StorageService } from './storage.service.js';

@ApiTags('Santé')
@Controller('health')
export class StorageHealthController {
  constructor(private readonly storage: StorageService) {}

  @Get('storage')
  @ApiOperation({
    summary: 'Vérifier la disponibilité réelle du stockage configuré',
  })
  async check() {
    try {
      return {
        success: true,
        message: 'Stockage disponible',
        data: await this.storage.checkHealth(),
      };
    } catch {
      throw new ServiceUnavailableException(
        'Le stockage configuré est indisponible.',
      );
    }
  }
}
