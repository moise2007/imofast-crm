import { IsIn } from 'class-validator';
import {
  ForbiddenException,
  Req,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { sanitizeUser } from '../../shared/utils/index.js';
import { UsersService } from './users.service.js';
import { CreateUserDto, UpdateUserDto } from '../../shared/dtos/index.js';
import {
  UserRole,
  UserStatus,
  ApiResponse as ApiResponseType,
} from '../../shared/interfaces/index.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole as UserRoleEnum } from '../../shared/enums/index.js';

class ApprovalDto {
  @IsIn(['active', 'suspended']) status: UserStatus;
}

@ApiTags('Utilisateurs')
@Controller('users')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER)
  @ApiOperation({ summary: 'Lister tous les utilisateurs' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'role', required: false, enum: UserRoleEnum })
  @ApiQuery({ name: 'status', required: false, enum: UserStatus })
  @ApiQuery({ name: 'sortBy', required: false, type: String })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] })
  @ApiResponse({ status: 200, description: 'Liste des utilisateurs' })
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('role') role?: UserRole,
    @Query('status') status?: UserStatus,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ): Promise<ApiResponseType> {
    const result = await this.usersService.findWithPagination(
      page ?? 1,
      limit ?? 20,
      search,
      role,
      status,
      sortBy || 'createdAt',
      sortOrder || 'desc',
    );
    return {
      success: true,
      message: 'Liste récupérée',
      data: result.data.map(sanitizeUser),
      meta: result.meta,
    };
  }

  @Get('stats')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER)
  @ApiOperation({ summary: 'Statistiques des utilisateurs' })
  @ApiResponse({ status: 200, description: 'Statistiques récupérées' })
  async getStats(): Promise<ApiResponseType> {
    return this.usersService.getStats();
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER)
  @ApiOperation({ summary: 'Récupérer un utilisateur par ID' })
  @ApiResponse({ status: 200, description: 'Utilisateur trouvé' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  async findById(@Param('id') id: string): Promise<ApiResponseType> {
    const user = await this.usersService.findById(id);
    if (!user) {
      return { success: false, message: 'Utilisateur non trouvé', data: null };
    }
    return {
      success: true,
      message: 'Utilisateur récupéré',
      data: sanitizeUser(user),
    };
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.SUPER_ADMIN)
  @ApiOperation({ summary: 'Créer un nouvel utilisateur' })
  @ApiResponse({ status: 201, description: 'Utilisateur créé' })
  @ApiResponse({
    status: 409,
    description: 'Conflit (username/email existant)',
  })
  async create(@Body() createUserDto: CreateUserDto): Promise<ApiResponseType> {
    if (createUserDto.role === UserRoleEnum.SUPER_ADMIN)
      throw new ForbiddenException(
        'Utilisez l’inscription super_admin avec le code secret',
      );
    return this.usersService.create(createUserDto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.SUPER_ADMIN)
  @ApiOperation({ summary: 'Mettre à jour un utilisateur' })
  @ApiResponse({ status: 200, description: 'Utilisateur mis à jour' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  @ApiResponse({
    status: 409,
    description: 'Conflit (username/email existant)',
  })
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<ApiResponseType> {
    const user = await this.usersService.findById(id);
    if (
      user?.role === UserRoleEnum.SUPER_ADMIN ||
      updateUserDto.role === UserRoleEnum.SUPER_ADMIN
    )
      throw new ForbiddenException('Modification du super_admin interdite ici');
    return this.usersService.update(id, updateUserDto);
  }

  @Patch(':id/approval')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN)
  async approve(
    @Param('id') id: string,
    @Body() body: ApprovalDto,
  ): Promise<ApiResponseType> {
    return this.usersService.approvePending(id, body.status);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.SUPER_ADMIN)
  @ApiOperation({ summary: "Changer le statut d'un utilisateur" })
  @ApiResponse({ status: 200, description: 'Statut mis à jour' })
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: UserStatus },
  ): Promise<ApiResponseType> {
    return this.usersService.updateStatus(id, body.status);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.SUPER_ADMIN)
  @ApiOperation({ summary: 'Supprimer un utilisateur' })
  @ApiResponse({ status: 200, description: 'Utilisateur supprimé' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  async delete(@Param('id') id: string): Promise<ApiResponseType> {
    return this.usersService.delete(id);
  }
}
