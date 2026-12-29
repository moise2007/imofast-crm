import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { PropertiesService } from './properties.service.js';
import { CreatePropertyDto, UpdatePropertyDto, PropertyFiltersDto } from '../../shared/dtos/index.js';
import { PropertyType, PropertyStatus, ProspectType, ApiResponse as ApiResponseType } from '../../shared/interfaces/index.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole as UserRoleEnum } from '../../shared/enums/index.js';

@ApiTags('Biens immobiliers')
@Controller('properties')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les biens avec filtres et pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'type', required: false, enum: PropertyType })
  @ApiQuery({ name: 'status', required: false, enum: PropertyStatus })
  @ApiQuery({ name: 'ownerId', required: false, type: String })
  @ApiQuery({ name: 'city', required: false, type: String })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'Liste des biens' })
  async findAll(@Query() filters: PropertyFiltersDto): Promise<ApiResponseType> {
    const result = await this.propertiesService.findWithFilters(filters);
    return { success: true, message: 'Liste récupérée', data: result.data, meta: result.meta };
  }

  @Get('stats')
  @ApiOperation({ summary: 'Statistiques des biens' })
  @ApiResponse({ status: 200, description: 'Statistiques récupérées' })
  async getStats(): Promise<ApiResponseType> {
    return this.propertiesService.getStats();
  }

  @Get('prospect/:prospectId')
  @ApiOperation({ summary: 'Lister les biens d\'un prospect' })
  @ApiQuery({ name: 'ownerType', required: true, enum: ProspectType })
  @ApiResponse({ status: 200, description: 'Liste des biens du prospect' })
  async findByProspect(
    @Param('prospectId') prospectId: string,
    @Query('ownerType') ownerType: ProspectType,
  ): Promise<ApiResponseType> {
    const properties = await this.propertiesService.findByOwner(prospectId, ownerType);
    return { success: true, message: 'Biens récupérés', data: properties };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Récupérer un bien par ID' })
  @ApiResponse({ status: 200, description: 'Bien trouvé' })
  @ApiResponse({ status: 404, description: 'Bien non trouvé' })
  async findById(@Param('id') id: string): Promise<ApiResponseType> {
    const property = await this.propertiesService.findById(id);
    if (!property) {
      return { success: false, message: 'Bien non trouvé', data: null };
    }
    return { success: true, message: 'Bien récupéré', data: property };
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER, UserRoleEnum.AGENT)
  @ApiOperation({ summary: 'Créer un nouveau bien' })
  @ApiResponse({ status: 201, description: 'Bien créé' })
  async create(@Body() createPropertyDto: CreatePropertyDto, @Req() req: { user: { userId: string; username: string } }): Promise<ApiResponseType> {
    return this.propertiesService.create(createPropertyDto, req.user.userId, req.user.username);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER, UserRoleEnum.AGENT)
  @ApiOperation({ summary: 'Mettre à jour un bien' })
  @ApiResponse({ status: 200, description: 'Bien mis à jour' })
  @ApiResponse({ status: 404, description: 'Bien non trouvé' })
  async update(
    @Param('id') id: string,
    @Body() updatePropertyDto: UpdatePropertyDto,
    @Req() req: { user: { userId: string; username: string } },
  ): Promise<ApiResponseType> {
    return this.propertiesService.update(id, updatePropertyDto, req.user.userId, req.user.username);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER)
  @ApiOperation({ summary: 'Supprimer un bien' })
  @ApiResponse({ status: 200, description: 'Bien supprimé' })
  @ApiResponse({ status: 404, description: 'Bien non trouvé' })
  async delete(@Param('id') id: string): Promise<ApiResponseType> {
    return this.propertiesService.delete(id);
  }
}