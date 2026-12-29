import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { DashboardService } from './dashboard.service.js';
import {ApiResponse as Type, ApiResponse as ApiResponseType } from '../../shared/interfaces/index.js';

@ApiTags('Tableau de bord')
@Controller('dashboard')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Récupérer la vue d\'ensemble du tableau de bord' })
  @ApiResponse({ status: 200, description: 'Vue d\'ensemble récupérée' })
  async getOverview(): Promise<ApiResponseType> {
    return this.dashboardService.getOverview();
  }

  @Get('activity')
  @ApiOperation({ summary: 'Récupérer l\'activité récente' })
  @ApiQuery({ name: 'dateFrom', required: false, type: String })
  @ApiQuery({ name: 'dateTo', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Activité récupérée' })
  async getActivity(
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ): Promise<ApiResponseType> {
    return this.dashboardService.getActivity(
      dateFrom || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      dateTo || new Date().toISOString().split('T')[0],
    );
  }
}