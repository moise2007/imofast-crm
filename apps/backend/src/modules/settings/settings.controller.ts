import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { SettingsService } from './settings.service.js';
import { ApiResponse as ApiResponseType } from '../../shared/interfaces/index.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole as UserRoleEnum } from '../../shared/enums/index.js';

@ApiTags('Paramètres')
@Controller('settings')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Récupérer tous les paramètres' })
  @ApiResponse({ status: 200, description: 'Paramètres récupérés' })
  async getAll(): Promise<ApiResponseType> {
    return this.settingsService.getAllSettings();
  }

  @Get('app')
  @ApiOperation({ summary: 'Récupérer les paramètres de l\'application' })
  @ApiResponse({ status: 200, description: 'Paramètres récupérés' })
  async getApp(): Promise<ApiResponseType> {
    return this.settingsService.getAppSettings();
  }

  @Patch('app')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN)
  @ApiOperation({ summary: 'Mettre à jour les paramètres de l\'application' })
  @ApiResponse({ status: 200, description: 'Paramètres mis à jour' })
  async updateApp(@Body() settings: Record<string, unknown>): Promise<ApiResponseType> {
    return this.settingsService.updateAppSettings(settings as any);
  }

  @Get('security')
  @ApiOperation({ summary: 'Récupérer les paramètres de sécurité' })
  @ApiResponse({ status: 200, description: 'Paramètres récupérés' })
  async getSecurity(): Promise<ApiResponseType> {
    return this.settingsService.getSecuritySettings();
  }

  @Patch('security')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN)
  @ApiOperation({ summary: 'Mettre à jour les paramètres de sécurité' })
  @ApiResponse({ status: 200, description: 'Paramètres mis à jour' })
  async updateSecurity(@Body() settings: Record<string, unknown>): Promise<ApiResponseType> {
    return this.settingsService.updateSecuritySettings(settings as any);
  }

  @Get('backup')
  @ApiOperation({ summary: 'Récupérer les paramètres de sauvegarde' })
  @ApiResponse({ status: 200, description: 'Paramètres récupérés' })
  async getBackup(): Promise<ApiResponseType> {
    return this.settingsService.getBackupSettings();
  }

  @Patch('backup')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN)
  @ApiOperation({ summary: 'Mettre à jour les paramètres de sauvegarde' })
  @ApiResponse({ status: 200, description: 'Paramètres mis à jour' })
  async updateBackup(@Body() settings: Record<string, unknown>): Promise<ApiResponseType> {
    return this.settingsService.updateBackupSettings(settings as any);
  }
}