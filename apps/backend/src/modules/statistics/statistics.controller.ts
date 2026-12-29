import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { StatisticsService } from './statistics.service.js';
import { ApiResponse as ApiResponseType } from '../../shared/interfaces/index.js';

@ApiTags('Statistiques')
@Controller('statistics')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get('prospects')
  @ApiOperation({ summary: 'Statistiques des prospects' })
  @ApiResponse({ status: 200, description: 'Statistiques récupérées' })
  async getProspects(): Promise<ApiResponseType> {
    return this.statisticsService.getProspectsStatistics();
  }

  @Get('calls')
  @ApiOperation({ summary: 'Statistiques des appels' })
  @ApiResponse({ status: 200, description: 'Statistiques récupérées' })
  async getCalls(): Promise<ApiResponseType> {
    return this.statisticsService.getCallsStatistics();
  }

  @Get('properties')
  @ApiOperation({ summary: 'Statistiques des biens' })
  @ApiResponse({ status: 200, description: 'Statistiques récupérées' })
  async getProperties(): Promise<ApiResponseType> {
    return this.statisticsService.getPropertiesStatistics();
  }

  @Get('commissions')
  @ApiOperation({ summary: 'Statistiques des commissions' })
  @ApiResponse({ status: 200, description: 'Statistiques récupérées' })
  async getCommissions(): Promise<ApiResponseType> {
    return this.statisticsService.getCommissionsStatistics();
  }
}