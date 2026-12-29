import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { CommissionsService } from './commissions.service.js';
import { CreateCommissionDto, UpdateCommissionDto, AddCommissionPaymentDto, CommissionFiltersDto } from '../../shared/dtos/index.js';
import { CommissionStatus, ApiResponse as ApiResponseType } from '../../shared/interfaces/index.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole as UserRoleEnum } from '../../shared/enums/index.js';

@ApiTags('Commissions')
@Controller('commissions')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class CommissionsController {
  constructor(private readonly commissionsService: CommissionsService) {}

  @Get()
  @ApiOperation({ summary: 'Lister les commissions avec filtres et pagination' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'prospectId', required: false, type: String })
  @ApiQuery({ name: 'propertyId', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: CommissionStatus })
  @ApiQuery({ name: 'responsibleUserId', required: false, type: String })
  @ApiQuery({ name: 'dateFrom', required: false, type: String })
  @ApiQuery({ name: 'dateTo', required: false, type: String })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'Liste des commissions' })
  async findAll(@Query() filters: CommissionFiltersDto): Promise<ApiResponseType> {
    const result = await this.commissionsService.findWithFilters(filters);
    return { success: true, message: 'Liste récupérée', data: result.data, meta: result.meta };
  }

  @Get('stats')
  @ApiOperation({ summary: 'Statistiques des commissions' })
  @ApiResponse({ status: 200, description: 'Statistiques récupérées' })
  async getStats(): Promise<ApiResponseType> {
    return this.commissionsService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Récupérer une commission par ID' })
  @ApiResponse({ status: 200, description: 'Commission trouvée' })
  @ApiResponse({ status: 404, description: 'Commission non trouvée' })
  async findById(@Param('id') id: string): Promise<ApiResponseType> {
    const commission = await this.commissionsService.findById(id);
    if (!commission) {
      return { success: false, message: 'Commission non trouvée', data: null };
    }
    return { success: true, message: 'Commission récupérée', data: commission };
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER)
  @ApiOperation({ summary: 'Créer une nouvelle commission' })
  @ApiResponse({ status: 201, description: 'Commission créée' })
  async create(@Body() createCommissionDto: CreateCommissionDto): Promise<ApiResponseType> {
    return this.commissionsService.create(createCommissionDto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER)
  @ApiOperation({ summary: 'Mettre à jour une commission' })
  @ApiResponse({ status: 200, description: 'Commission mise à jour' })
  @ApiResponse({ status: 404, description: 'Commission non trouvée' })
  async update(@Param('id') id: string, @Body() updateCommissionDto: UpdateCommissionDto): Promise<ApiResponseType> {
    return this.commissionsService.update(id, updateCommissionDto);
  }

  @Post(':id/payments')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER)
  @ApiOperation({ summary: 'Ajouter un paiement à une commission' })
  @ApiResponse({ status: 200, description: 'Paiement ajouté' })
  @ApiResponse({ status: 404, description: 'Commission non trouvée' })
  async addPayment(@Param('id') id: string, @Body() addPaymentDto: AddCommissionPaymentDto): Promise<ApiResponseType> {
    return this.commissionsService.addPayment(id, addPaymentDto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN)
  @ApiOperation({ summary: 'Supprimer une commission' })
  @ApiResponse({ status: 200, description: 'Commission supprimée' })
  @ApiResponse({ status: 404, description: 'Commission non trouvée' })
  async delete(@Param('id') id: string): Promise<ApiResponseType> {
    return this.commissionsService.delete(id);
  }
}