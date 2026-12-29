import {
  NotFoundException,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import type { ProspectActor } from './prospects.service.js';
import { ProspectStatusDto } from './dto/prospect.dto.js';
import {
  ProspectStatisticsService,
  ProspectStatisticsDto,
} from './prospect-statistics.service.js';
import { ProspectsService } from './prospects.service.js';
import {
  CreateProspectDto,
  UpdateProspectDto,
  ProspectFiltersDto,
} from '../../shared/dtos/index.js';
import {
  ProspectType,
  ProspectStatus,
  ApiResponse as ApiResponseType,
} from '../../shared/interfaces/index.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole as UserRoleEnum } from '../../shared/enums/index.js';

@ApiTags('Prospects')
@Controller('prospects')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class ProspectsController {
  constructor(
    private readonly prospectsService: ProspectsService,
    private readonly statistics: ProspectStatisticsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lister les prospects avec filtres et pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'type', required: false, enum: ProspectType })
  @ApiQuery({ name: 'status', required: false, enum: ProspectStatus })
  @ApiQuery({ name: 'assignedUserId', required: false, type: String })
  @ApiQuery({ name: 'neighborhood', required: false, type: String })
  @ApiQuery({ name: 'dateFrom', required: false, type: String })
  @ApiQuery({ name: 'dateTo', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'Liste des prospects' })
  async findAll(
    @Query() filters: ProspectFiltersDto,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    const result = await this.prospectsService.findWithFilters(
      filters,
      req.user,
    );
    return {
      success: true,
      message: 'Liste récupérée',
      data: result.data,
      meta: result.meta,
    };
  }

  @Get('legacy-import')
  legacyStatus(){return {success:true,message:'Les anciennes bases sont accessibles uniquement depuis le desktop',data:{available:false,pending:0}};}

  @Get('stats')
  @ApiOperation({ summary: 'Statistiques des prospects' })
  @ApiResponse({ status: 200, description: 'Statistiques récupérées' })
  async getStats(
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.prospectsService.getStats(req.user);
  }

  @Get('statistics')
  statisticsView(
    @Query() query: ProspectStatisticsDto,
    @Req() req: { user: ProspectActor },
  ) {
    return this.statistics.get(query, req.user);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Récupérer un prospect par ID' })
  @ApiResponse({ status: 200, description: 'Prospect trouvé' })
  @ApiResponse({ status: 404, description: 'Prospect non trouvé' })
  async findById(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    const prospect = await this.prospectsService.requireAccessible(
      id,
      req.user,
    );
    if (!prospect) {
      throw new NotFoundException('Prospect non trouvé');
    }
    return { success: true, message: 'Prospect récupéré', data: prospect };
  }

  @Get(':id/history')
  @ApiOperation({ summary: "Récupérer l'historique d'un prospect" })
  @ApiResponse({ status: 200, description: 'Historique récupéré' })
  @ApiResponse({ status: 404, description: 'Prospect non trouvé' })
  async getHistory(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.prospectsService.getHistory(id, req.user);
  }

  @Get(':id/activities')
  @ApiOperation({ summary: "Récupérer les activités d'un prospect" })
  @ApiResponse({ status: 200, description: 'Activités récupérées' })
  @ApiResponse({ status: 404, description: 'Prospect non trouvé' })
  async getActivities(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.prospectsService.getActivities(id, req.user);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER, UserRoleEnum.AGENT)
  @ApiOperation({ summary: 'Créer un nouveau prospect' })
  @ApiResponse({ status: 201, description: 'Prospect créé' })
  async create(
    @Body() createProspectDto: CreateProspectDto,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.prospectsService.create(
      createProspectDto,
      req.user.userId,
      req.user.username,
      req.user,
    );
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER, UserRoleEnum.AGENT)
  @ApiOperation({ summary: 'Mettre à jour un prospect' })
  @ApiResponse({ status: 200, description: 'Prospect mis à jour' })
  @ApiResponse({ status: 404, description: 'Prospect non trouvé' })
  async update(
    @Param('id') id: string,
    @Body() updateProspectDto: UpdateProspectDto,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.prospectsService.update(
      id,
      updateProspectDto,
      req.user.userId,
      req.user.username,
      req.user,
    );
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER, UserRoleEnum.AGENT)
  @ApiOperation({ summary: "Changer le statut d'un prospect" })
  @ApiResponse({ status: 200, description: 'Statut mis à jour' })
  async updateStatus(
    @Param('id') id: string,
    @Body() body: ProspectStatusDto,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.prospectsService.updateStatus(
      id,
      body.status,
      req.user.userId,
      req.user.username,
      req.user,
    );
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER)
  @ApiOperation({ summary: 'Supprimer un prospect' })
  @ApiResponse({ status: 200, description: 'Prospect supprimé' })
  @ApiResponse({ status: 404, description: 'Prospect non trouvé' })
  async delete(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.prospectsService.delete(id, req.user);
  }
}