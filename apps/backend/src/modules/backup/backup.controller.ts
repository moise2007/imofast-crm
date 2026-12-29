import { Controller, Get, Post, Delete, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { BackupService } from './backup.service.js';
import { BackupRestoreDto } from '../../shared/dtos/index.js';
import { ApiResponse as ApiResponseType } from '../../shared/interfaces/index.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole as UserRoleEnum } from '../../shared/enums/index.js';

@ApiTags('Sauvegardes')
@Controller('backup')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRoleEnum.ADMIN)
@ApiBearerAuth()
export class BackupController {
  constructor(private readonly backupService: BackupService) {}

  @Get()
  @ApiOperation({ summary: 'Lister toutes les sauvegardes' })
  @ApiResponse({ status: 200, description: 'Liste des sauvegardes' })
  async list(): Promise<ApiResponseType> {
    return this.backupService.listBackups();
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN)
  @ApiOperation({ summary: 'Créer une nouvelle sauvegarde' })
  @ApiResponse({ status: 201, description: 'Sauvegarde créée' })
  async create(): Promise<ApiResponseType> {
    return this.backupService.createBackup();
  }

  @Post('restore')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN)
  @ApiOperation({ summary: 'Restaurer une sauvegarde' })
  @ApiResponse({ status: 200, description: 'Restauration effectuée' })
  @ApiResponse({ status: 404, description: 'Sauvegarde non trouvée' })
  async restore(@Body() body: BackupRestoreDto): Promise<ApiResponseType> {
    if (!body.confirm) {
      return { success: false, message: 'Confirmation requise pour la restauration', data: null };
    }
    return this.backupService.restoreBackup(body.backupName);
  }

  @Delete()
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN)
  @ApiOperation({ summary: 'Supprimer une sauvegarde' })
  @ApiResponse({ status: 200, description: 'Sauvegarde supprimée' })
  @ApiResponse({ status: 404, description: 'Sauvegarde non trouvée' })
  async delete(@Query('backupName') backupName: string): Promise<ApiResponseType> {
    return this.backupService.deleteBackup(backupName);
  }
}