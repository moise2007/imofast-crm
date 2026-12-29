import { DomainRouter } from '../../shared/domain/router.js';
import { StorageService } from '../../common/storage/storage.service.js';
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
import {
  ProspectsService,
  type ProspectActor,
} from '../prospects/prospects.service.js';
import { CallsService } from './calls.service.js';
import {
  CreateCallDto,
  UpdateCallDto,
  CallFiltersDto,
} from '../../shared/dtos/index.js';
import {
  CallResult,
  ProspectStatus,
  ApiResponse as ApiResponseType,
} from '../../shared/interfaces/index.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole as UserRoleEnum } from '../../shared/enums/index.js';

@ApiTags('Appels')
@Controller('calls')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class CallsController {
  constructor(
    private readonly storage: StorageService,
    private readonly callsService: CallsService,
    private readonly prospects: ProspectsService,
  ) {}

  @Get('tracking')
  tracking(
    @Query() filters: CallFiltersDto,
    @Req() req: { user: ProspectActor },
  ) {
    return new DomainRouter(this.storage).callTracking.get(filters, req.user);
  }

  @Get()
  @ApiOperation({ summary: 'Lister les appels avec filtres et pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'prospectId', required: false, type: String })
  @ApiQuery({ name: 'userId', required: false, type: String })
  @ApiQuery({ name: 'result', required: false, enum: CallResult })
  @ApiQuery({ name: 'dateFrom', required: false, type: String })
  @ApiQuery({ name: 'dateTo', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'Liste des appels' })
  async findAll(
    @Query() filters: CallFiltersDto,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    const result = await this.callsService.findWithFilters(filters, req.user);
    return {
      success: true,
      message: 'Liste récupérée',
      data: result.data,
      meta: result.meta,
    };
  }

  @Get('stats')
  @ApiOperation({ summary: 'Statistiques des appels' })
  @ApiResponse({ status: 200, description: 'Statistiques récupérées' })
  async getStats(
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.callsService.getStats(req.user);
  }

  @Get('prospect/:prospectId')
  @ApiOperation({ summary: "Lister les appels d'un prospect" })
  @ApiResponse({ status: 200, description: 'Liste des appels du prospect' })
  async findByProspect(
    @Param('prospectId') prospectId: string,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    await this.prospects.requireAccessible(prospectId, req.user);
    const calls = await this.callsService.findByProspect(prospectId);
    return { success: true, message: 'Appels récupérés', data: calls };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Récupérer un appel par ID' })
  @ApiResponse({ status: 200, description: 'Appel trouvé' })
  @ApiResponse({ status: 404, description: 'Appel non trouvé' })
  async findById(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    const call = await this.callsService.findById(id);
    if (!call) {
      throw new NotFoundException('Appel non trouvé');
    }
    await this.prospects.requireAccessible(call.prospectId, req.user);
    return { success: true, message: 'Appel récupéré', data: call };
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER, UserRoleEnum.AGENT)
  @ApiOperation({ summary: 'Enregistrer un nouvel appel' })
  @ApiResponse({ status: 201, description: 'Appel enregistré' })
  @ApiResponse({ status: 404, description: 'Prospect non trouvé' })
  async create(
    @Body() createCallDto: CreateCallDto,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return new DomainRouter(this.storage).followup.recordCall(
      createCallDto.prospectId,
      createCallDto,
      req.user,
    );
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER, UserRoleEnum.AGENT)
  @ApiOperation({ summary: 'Mettre à jour un appel' })
  @ApiResponse({ status: 200, description: 'Appel mis à jour' })
  @ApiResponse({ status: 404, description: 'Appel non trouvé' })
  async update(
    @Param('id') id: string,
    @Body() updateCallDto: UpdateCallDto,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.callsService.update(id, updateCallDto, req.user);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER)
  @ApiOperation({ summary: 'Supprimer un appel' })
  @ApiResponse({ status: 200, description: 'Appel supprimé' })
  @ApiResponse({ status: 404, description: 'Appel non trouvé' })
  async delete(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.callsService.delete(id, req.user);
  }
}
