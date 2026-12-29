import { DomainRouter } from '../../shared/domain/router.js';
import { StorageService } from '../../common/storage/storage.service.js';
import {
  CalendarEntryDto,
  CalendarStatusDto,
} from '../planning/planning.dto.js';
import type { ProspectActor } from '../prospects/prospects.service.js';
import {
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
import { CalendarService } from './calendar.service.js';
import {
  CreateCalendarActivityDto,
  UpdateCalendarActivityDto,
  CalendarFiltersDto,
} from '../../shared/dtos/index.js';
import {
  CalendarActivityType,
  AppointmentStatus,
  ApiResponse as ApiResponseType,
} from '../../shared/interfaces/index.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole as UserRoleEnum } from '../../shared/enums/index.js';

@ApiTags('Calendrier')
@Controller('calendar')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class CalendarController {
  constructor(
    private readonly calendarService: CalendarService,
    private readonly storage: StorageService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Récupérer le calendrier avec filtres' })
  @ApiQuery({ name: 'userId', required: false, type: String })
  @ApiQuery({ name: 'type', required: false, enum: CalendarActivityType })
  @ApiQuery({ name: 'status', required: false, enum: AppointmentStatus })
  @ApiQuery({ name: 'dateFrom', required: true, type: String })
  @ApiQuery({ name: 'dateTo', required: true, type: String })
  @ApiResponse({ status: 200, description: 'Activités du calendrier' })
  async getCalendar(
    @Query() filters: CalendarFiltersDto,
    @Req() req: { user: ProspectActor },
  ): Promise<unknown> {
    return new DomainRouter(this.storage).planning.list(
      req.user,
      filters.dateFrom,
      filters.dateTo,
    );
  }

  @Get('conflicts')
  @ApiOperation({ summary: 'Détecter les conflits horaires' })
  @ApiQuery({ name: 'userId', required: true, type: String })
  @ApiQuery({ name: 'startDate', required: true, type: String })
  @ApiQuery({ name: 'startTime', required: true, type: String })
  @ApiQuery({ name: 'endDate', required: true, type: String })
  @ApiQuery({ name: 'endTime', required: true, type: String })
  @ApiResponse({ status: 200, description: 'Conflits détectés' })
  async detectConflicts(
    @Query('userId') userId: string,
    @Query('startDate') startDate: string,
    @Query('startTime') startTime: string,
    @Query('endDate') endDate: string,
    @Query('endTime') endTime: string,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.calendarService.detectConflicts(
      req.user.userId,
      startDate,
      startTime,
      endDate,
      endTime,
    );
  }

  @Post() create(
    @Body() dto: CalendarEntryDto,
    @Req() req: { user: ProspectActor },
  ) {
    return new DomainRouter(this.storage).handle(
      'POST',
      'calendar',
      dto,
      req.user,
    );
  }
  @Patch(':id/status') status(
    @Param('id') id: string,
    @Body() dto: CalendarStatusDto,
    @Req() req: { user: ProspectActor },
  ) {
    return new DomainRouter(this.storage).handle(
      'PATCH',
      `calendar/${id}/status`,
      dto,
      req.user,
    );
  }
  @Patch(':id') update(
    @Param('id') id: string,
    @Body() dto: CalendarEntryDto,
    @Req() req: { user: ProspectActor },
  ) {
    return new DomainRouter(this.storage).handle(
      'PATCH',
      `calendar/${id}`,
      dto,
      req.user,
    );
  }
  @Delete(':id') remove(
    @Param('id') id: string,
    @Req() req: { user: ProspectActor },
  ) {
    return new DomainRouter(this.storage).handle(
      'DELETE',
      `calendar/${id}`,
      undefined,
      req.user,
    );
  }

  @Post('sync/calls')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER, UserRoleEnum.AGENT)
  @ApiOperation({ summary: 'Synchroniser les appels vers le calendrier' })
  @ApiResponse({ status: 200, description: 'Appels synchronisés' })
  async syncCalls(
    @Body() body: CalendarFiltersDto,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.calendarService.syncFromCalls(
      req.user.userId,
      body.dateFrom,
      body.dateTo,
    );
  }

  @Post('sync/appointments')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER, UserRoleEnum.AGENT)
  @ApiOperation({ summary: 'Synchroniser les rendez-vous vers le calendrier' })
  @ApiResponse({ status: 200, description: 'Rendez-vous synchronisés' })
  async syncAppointments(
    @Body() body: CalendarFiltersDto,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.calendarService.syncFromAppointments(
      req.user.userId,
      body.dateFrom,
      body.dateTo,
    );
  }

  @Post('sync/commissions')
  @UseGuards(RolesGuard)
  @Roles(UserRoleEnum.ADMIN, UserRoleEnum.MANAGER, UserRoleEnum.AGENT)
  @ApiOperation({ summary: 'Synchroniser les commissions vers le calendrier' })
  @ApiResponse({ status: 200, description: 'Commissions synchronisées' })
  async syncCommissions(
    @Body() body: CalendarFiltersDto,
    @Req() req: { user: ProspectActor },
  ): Promise<ApiResponseType> {
    return this.calendarService.syncFromCommissions(
      req.user.userId,
      body.dateFrom,
      body.dateTo,
    );
  }
}
