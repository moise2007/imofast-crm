import { CallTrackingService } from '../../modules/tracking/call-tracking.service.js';
import { AppointmentTrackingService } from '../../modules/tracking/appointment-tracking.service.js';
import { nowISO } from '../utils/index.js';
import { PlanningService } from '../../modules/planning/planning.service.js';
import {
  PlanningRulesDto,
  ApplyPlanningDto,
  CalendarEntryDto,
  CalendarStatusDto,
} from '../../modules/planning/planning.dto.js';
import { LegacyProspectsImportService } from '../../modules/prospects/legacy-prospects-import.service.js';
import {
  WeeklyPlansService,
  SaveWeeklyPlanDto,
} from '../../modules/weekly-plans/weekly-plans.service.js';
import { plainToInstance, type ClassConstructor } from 'class-transformer';
import { validateSync } from 'class-validator';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { StorageService } from '../../common/storage/storage.service.js';
import * as DTO from '../dtos/index.js';
import { ProspectStatusDto } from '../../modules/prospects/dto/prospect.dto.js';
import {
  ProspectsService,
  type ProspectActor,
} from '../../modules/prospects/prospects.service.js';
import {
  ProspectStatisticsService,
  ProspectStatisticsDto,
} from '../../modules/prospects/prospect-statistics.service.js';
import { UsersService } from '../../modules/users/users.service.js';
import { CallsService } from '../../modules/calls/calls.service.js';
import { AppointmentsService } from '../../modules/appointments/appointments.service.js';
import { PropertiesService } from '../../modules/properties/properties.service.js';
import { CommissionsService } from '../../modules/commissions/commissions.service.js';
import { CalendarService } from '../../modules/calendar/calendar.service.js';
import { ObjectivesService } from '../../modules/objectives/objectives.service.js';
import { SettingsService } from '../../modules/settings/settings.service.js';
import {
  CreateFollowupDto,
  FollowupStatusDto,
} from '../../modules/prospect-followup/prospect-followup.dto.js';
import { ProspectFollowupService } from '../../modules/prospect-followup/prospect-followup.service.js';
export function validateBody<T extends object>(
  type: ClassConstructor<T>,
  value: unknown,
): T {
  const dto = plainToInstance(type, value ?? {}, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errors.length)
    throw new BadRequestException(
      errors.flatMap((e) => Object.values(e.constraints ?? {})),
    );
  return dto;
}
export class DomainRouter {
  readonly users: UsersService;
  readonly prospects: ProspectsService;
  readonly calls: CallsService;
  readonly appointments: AppointmentsService;
  readonly properties: PropertiesService;
  readonly commissions: CommissionsService;
  readonly calendar: CalendarService;
  readonly objectives: ObjectivesService;
  readonly settings: SettingsService;
  readonly followup: ProspectFollowupService;
  readonly statistics: ProspectStatisticsService;
  readonly planning: PlanningService;
  readonly appointmentTracking: AppointmentTrackingService;
  readonly callTracking: CallTrackingService;
  constructor(readonly storage: StorageService) {
    this.users = new UsersService(storage);
    this.prospects = new ProspectsService(storage);
    this.calls = new CallsService(storage, this.prospects);
    this.appointments = new AppointmentsService(storage);
    this.properties = new PropertiesService(storage);
    this.commissions = new CommissionsService(storage);
    this.calendar = new CalendarService(
      storage,
      this.calls,
      this.appointments,
      this.commissions,
    );
    this.objectives = new ObjectivesService(
      storage,
      this.calls,
      this.prospects,
      this.properties,
      this.appointments,
    );
    this.settings = new SettingsService(storage);
    this.followup = new ProspectFollowupService(
      storage,
      this.prospects,
      this.calls,
      this.calendar,
      this.appointments,
    );
    this.planning = new PlanningService(
      storage,
      this.prospects,
      this.calendar,
      this.followup,
      this.appointments,
    );
    this.appointmentTracking = new AppointmentTrackingService(
      storage,
      this.appointments,
      this.prospects,
      this.calendar,
      this.planning,
      this.followup,
    );
    this.callTracking = new CallTrackingService(
      storage,
      this.calls,
      this.prospects,
      this.calendar,
    );
    this.statistics = new ProspectStatisticsService(this.prospects, this.users);
  }
  async handle(
    method: string,
    path: string,
    body: unknown,
    actor: ProspectActor,
  ): Promise<unknown> {
    const url = new URL(path, 'http://domain/');
    const p = url.pathname
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .map(decodeURIComponent);
    const query = Object.fromEntries(url.searchParams);
    const [kind, id, action, child] = p;
    if (method === 'DELETE' && actor.role === 'agent' && kind !== 'calendar')
      throw new ForbiddenException('Suppression réservée aux responsables');
    if (kind === 'calendar') {
      if (method === 'POST' && id === 'automatic' && action === 'preview')
        return this.planning.preview(
          validateBody(PlanningRulesDto, body),
          actor,
        );
      if (method === 'POST' && id === 'automatic' && action === 'apply')
        return this.planning.apply(validateBody(ApplyPlanningDto, body), actor);
      if (method === 'GET' && !id)
        return this.planning.list(
          actor,
          query.dateFrom ?? nowISO().slice(0, 10),
          query.dateTo ?? nowISO().slice(0, 10),
        );
      if (method === 'POST' && !id)
        return this.planning.save(validateBody(CalendarEntryDto, body), actor);
      if (method === 'PATCH' && id && action === 'status')
        return this.planning.status(
          id,
          validateBody(CalendarStatusDto, body).status,
          actor,
        );
      if (method === 'PATCH' && id && !action)
        return this.planning.save(
          validateBody(CalendarEntryDto, body),
          actor,
          id,
        );
      if (method === 'DELETE' && id) return this.planning.remove(id, actor);
    }
    if (kind === 'prospects') {
      if (id === 'legacy-import' && method === 'POST') {
        const dto = body as { source: any; sourceId: string };
        return new LegacyProspectsImportService(
          this.storage,
          this.prospects,
        ).importSource(dto.source, dto.sourceId, actor);
      }
      if (method === 'GET' && !id) {
        const result = await this.prospects.findWithFilters(
          validateBody(DTO.ProspectFiltersDto, query),
          actor,
        );
        return {
          success: true,
          data: result.data,
          meta: result.meta,
          message: 'Prospects récupérés',
        };
      }
      if (method === 'GET' && id === 'stats')
        return this.prospects.getStats(actor);
      if (method === 'GET' && id === 'statistics')
        return this.statistics.get(
          validateBody(ProspectStatisticsDto, query),
          actor,
        );
      if (method === 'POST' && !id)
        return this.prospects.create(
          validateBody(DTO.CreateProspectDto, body),
          actor.userId,
          actor.username,
          actor,
        );
      if (id && method === 'GET' && action === 'history')
        return this.prospects.getHistory(id, actor);
      if (id && method === 'GET' && action === 'activities')
        return this.prospects.getActivities(id, actor);
      if (id && method === 'GET')
        return {
          success: true,
          data: await this.prospects.requireAccessible(id, actor),
          message: 'Prospect récupéré',
        };
      if (id && method === 'PATCH' && action === 'status')
        return this.prospects.updateStatus(
          id,
          validateBody(ProspectStatusDto, body).status,
          actor.userId,
          actor.username,
          actor,
        );
      if (id && method === 'PATCH' && action === 'follow-ups' && child)
        return this.followup.status(
          id,
          child,
          validateBody(FollowupStatusDto, body).status,
          actor,
        );
      if (id && method === 'POST' && action === 'calls')
        return this.followup.recordCall(
          id,
          validateBody(DTO.CreateCallDto, body),
          actor,
        );
      if (id && method === 'POST' && action === 'follow-ups')
        return this.followup.create(
          id,
          validateBody(CreateFollowupDto, body),
          actor,
        );
      if (id && method === 'PATCH' && !action)
        return this.prospects.update(
          id,
          validateBody(DTO.UpdateProspectDto, body),
          actor.userId,
          actor.username,
          actor,
        );
      if (id && method === 'DELETE') return this.prospects.delete(id, actor);
    }
    if (kind === 'weekly-plans') {
      const plans = new WeeklyPlansService(this.storage);
      if (method === 'GET' && !id) return plans.list(actor);
      if ((method === 'POST' && !id) || (method === 'PATCH' && id))
        return plans.save(validateBody(SaveWeeklyPlanDto, body), actor, id);
    }
    if (kind === 'objectives') {
      if (method === 'POST' && id === 'refresh') {
        if (actor.role === 'agent') throw new ForbiddenException();
        return this.objectives.refreshAllProgress();
      }

      if (method === 'GET' && id === 'progress')
        return this.objectives.getProgress(
          actor.role === 'agent' ? actor.userId : query.userId,
        );
      if (method === 'GET' && !id) {
        const filters = validateBody(DTO.ObjectiveFiltersDto, query);
        if (actor.role === 'agent') filters.userId = actor.userId;
        const r = await this.objectives.findWithFilters(filters);
        return {
          success: true,
          data: r.data,
          meta: r.meta,
          message: 'Objectifs récupérés',
        };
      }
      if (method === 'POST' && !id) {
        const dto = validateBody(DTO.CreateObjectiveDto, body);
        if (
          actor.role === 'agent' &&
          (dto.isTeamObjective || (dto.userId && dto.userId !== actor.userId))
        )
          throw new ForbiddenException();
        return this.objectives.create(dto, actor.userId);
      }
      if (id) {
        const objective = await this.objectives.findById(id);
        if (
          !objective ||
          (actor.role === 'agent' && objective.userId !== actor.userId)
        )
          throw new NotFoundException();
        if (method === 'PATCH' && action === 'refresh') {
          if (actor.role === 'agent') throw new ForbiddenException();
          return this.objectives.refreshProgress(id);
        }
        if (method === 'PATCH') {
          const dto = validateBody(DTO.UpdateObjectiveDto, body);
          if (dto.current !== undefined)
            throw new BadRequestException(
              'La progression est calculée automatiquement',
            );
          return this.objectives.update(id, dto);
        }
        if (method === 'DELETE') return this.objectives.delete(id);
        if (method === 'GET')
          return {
            success: true,
            data: objective,
            message: 'Objectif récupéré',
          };
      }
    }
    if (kind === 'appointments') {
      if (method === 'GET' && id === 'stats')
        return this.appointmentTracking.stats(actor);
      if (method === 'GET' && !id)
        return this.appointmentTracking.list(
          validateBody(DTO.AppointmentFiltersDto, query),
          actor,
        );
      if (method === 'GET' && id === 'prospect' && action) {
        await this.prospects.requireAccessible(action, actor);
        return this.appointmentTracking.list(
          validateBody(DTO.AppointmentFiltersDto, {
            ...query,
            prospectId: action,
          }),
          actor,
        );
      }
      if (method === 'GET' && id)
        return this.appointmentTracking.get(id, actor);
      if (method === 'POST' && !id)
        return this.appointmentTracking.create(
          validateBody(DTO.CreateAppointmentDto, body),
          actor,
        );
      if (method === 'PATCH' && id && action === 'status') {
        const dto = validateBody(DTO.UpdateAppointmentDto, body);
        if (!dto.status) throw new BadRequestException('Statut requis');
        return this.appointmentTracking.status(
          id,
          dto.status,
          actor,
          dto.report,
          dto.expectedUpdatedAt,
        );
      }
      if (method === 'PATCH' && id && !action)
        return this.appointmentTracking.update(
          id,
          validateBody(DTO.UpdateAppointmentDto, body),
          actor,
        );
      if (method === 'DELETE' && id)
        return this.appointmentTracking.remove(id, actor);
    }
    if (kind === 'calls') {
      if (method === 'GET' && id === 'tracking')
        return this.callTracking.get(
          validateBody(DTO.CallFiltersDto, query),
          actor,
        );
      if (method === 'GET' && !id) {
        const r = await this.calls.findWithFilters(
          validateBody(DTO.CallFiltersDto, query),
          actor,
        );
        return {
          success: true,
          data: r.data,
          meta: r.meta,
          message: 'Appels récupérés',
        };
      }
      if (method === 'POST' && !id) {
        const dto = validateBody(DTO.CreateCallDto, body);
        return this.followup.recordCall(dto.prospectId, dto, actor);
      }
      if (id) {
        const call = await this.calls.findById(id);
        if (!call) throw new NotFoundException();
        await this.prospects.requireAccessible(call.prospectId, actor);
        if (method === 'GET')
          return { success: true, data: call, message: 'Appel récupéré' };
        if (method === 'PATCH')
          return this.calls.update(
            id,
            validateBody(DTO.UpdateCallDto, body),
            actor,
          );
        if (method === 'DELETE') return this.calls.delete(id, actor);
      }
    }
    if (kind === 'users' && method === 'GET') {
      if (actor.role === 'agent') throw new ForbiddenException();
      const rows = (await this.users.findAll())
        .map(({ passwordHash, accessCodeHash, ...user }) => user)
        .filter((u) => !query.status || u.status === query.status);
      return {
        success: true,
        data: rows,
        meta: {
          page: 1,
          limit: rows.length,
          total: rows.length,
          totalPages: 1,
        },
        message: 'Utilisateurs en cache',
      };
    }
    if (kind === 'settings' && method === 'GET')
      return this.settings.getAllSettings();
    throw new NotFoundException(
      'Cette opération exige le service en ligne ou n’est pas disponible hors ligne',
    );
  }
}
